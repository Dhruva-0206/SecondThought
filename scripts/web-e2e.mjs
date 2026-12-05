// node scripts/web-e2e.mjs -> clicks through the whole story in Chrome and writes docs/screenshots/*.png.
// Needs: server on :8788, web on :3000, Chrome, and .env (the friend key is used ONLY here, to stand in for MetaMask).
import { chromium } from "playwright-core";
import { rmSync } from "node:fs";
import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { sepolia } from "viem/chains";

process.loadEnvFile(".env");
const WEB = process.env.WEB_URL ?? "http://localhost:3000";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const key = process.env.SEPOLIA_FRIEND_PRIVATE_KEY;
const account = privateKeyToAccount(key.startsWith("0x") ? key : `0x${key}`);
const wallet = createWalletClient({ account, chain: sepolia, transport: http(process.env.SEPOLIA_RPC_URL) });
const shots = "docs/screenshots";
const errors = [];

// EIP-1193 stand-in for MetaMask: accounts + sends are handled here, reads go to the Sepolia RPC.
async function rpc(method, params = []) {
  if (method === "eth_requestAccounts" || method === "eth_accounts") return [account.address];
  if (method === "eth_chainId") return "0xaa36a7";
  if (method === "wallet_switchEthereumChain") return null;
  if (method === "eth_sendTransaction") return wallet.sendTransaction({ to: params[0].to, data: params[0].data });
  const r = await fetch(process.env.SEPOLIA_RPC_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const j = await r.json();
  if (j.error) throw Object.assign(new Error(j.error.message), { code: j.error.code, data: j.error.data });
  return j.result;
}

// Start from clean server data, like `pnpm demo` does (the weekly repeat-category rule would block the third coffee).
rmSync("server/data", { recursive: true, force: true });
const browser = await chromium.launch({ executablePath: CHROME });
const ctx = await browser.newContext({ viewport: { width: 1000, height: 900 } });
await ctx.exposeFunction("__rpc", async (method, params) => {
  try { return { result: await rpc(method, params) }; } catch (e) { return { error: { message: e.message, code: e.code ?? -32000 } }; }
});
await ctx.addInitScript(() => {
  window.ethereum = {
    isMetaMask: true,
    request: async ({ method, params }) => { const r = await window.__rpc(method, params); if (r.error) throw Object.assign(new Error(r.error.message), r.error); return r.result; },
    on() {}, removeListener() {},
  };
});
const watch = (p) => {
  p.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) errors.push(`${p.url()} ${m.text().slice(0, 160)}`); });
  p.on("pageerror", (e) => errors.push(`PAGEERROR ${e.message.slice(0, 160)}`));
};
const shot = async (p, name, full = true) => { await p.addStyleTag({ content: "header{position:static!important}" }); return p.screenshot({ path: `${shots}/${name}.png`, fullPage: full }); };
const step = (s) => console.log(`- ${s}`);

const a = await ctx.newPage();
watch(a);

// 1. Setup: create agents (self-serve), then switch to the demo account.
step("setup: create my agents");
await a.goto(`${WEB}/`, { waitUntil: "networkidle", timeout: 90000 });
const fresh = `e2e${Date.now().toString(36).slice(-6)}`;
await a.fill("#name", fresh);
await a.getByRole("button", { name: "Create my agents" }).click();
await a.waitForSelector("text=Your agents are live", { timeout: 90000 });
await a.waitForSelector("text=Rules verified", { timeout: 150000 });
await shot(a, "01-setup-created");
step("setup: demo account profile");
await a.getByText("Use demo account").click();
await a.waitForURL("**/shop",{ timeout: 30000 }); // the demo button goes straight to the shop
await a.goto(`${WEB}/`, { waitUntil: "networkidle" });
await a.waitForSelector("text=Rules verified", { timeout: 60000 });
await a.waitForTimeout(1500);
await shot(a, "02-setup-demo-profile");

// 2. Shop: the three outcomes.
await a.goto(`${WEB}/shop`, { waitUntil: "networkidle" });
await shot(a, "03-shop");
for (const [item, wait, file] of [
  ["Coffee", "Allowed", "04-shop-allow"],
  ["Late-night Zomato order", "Blocked, saved instead", "05-shop-block-and-save"],
  ["Laptop", "Needs approval", "06-shop-needs-approval"],
]) {
  step(`shop: buy ${item}`);
  await a.getByRole("button", { name: `Buy ${item}` }).click();
  await a.waitForSelector(`text=${wait}`, { timeout: 90000 });
  await a.waitForTimeout(600);
  await shot(a, file);
}

// 3. Friend (second tab, MetaMask stand-in): refuse, then try to change the limit.
const b = await ctx.newPage();
watch(b);
step("friend: connect and refuse the laptop");
await b.goto(`${WEB}/friend`, { waitUntil: "networkidle" });
await b.getByRole("button", { name: "Connect MetaMask" }).click();
await b.waitForSelector("text=Connected on Sepolia", { timeout: 20000 });
await b.waitForSelector("text=Needs approval", { timeout: 30000 });
await shot(b, "07-friend-pending");
await b.getByRole("button", { name: "Refuse" }).first().click();
await b.waitForSelector("text=Refused on ENS", { timeout: 120000 });
step("shop tab updates live");
await a.waitForSelector("text=/Refused by .* on ENS/", { timeout: 60000 });
await shot(a, "08-shop-friend-refused");
step("friend: try to change the spending limit");
await b.getByRole("button", { name: "Try to change their spending limit" }).click();
await b.waitForSelector('[data-testid="blocked-card"]', { timeout: 30000 });
await shot(b, "09-friend-blocked");

// 3b. Approve path: the server pays once when the friend approves.
step("shop: concert ticket needs approval, friend approves, server pays");
await a.getByRole("button", { name: "Buy Concert ticket" }).click();
await a.waitForSelector("text=Needs approval", { timeout: 90000 });
await b.goto(`${WEB}/friend`, { waitUntil: "networkidle" });
// wagmi may reconnect on its own (the first visit stored the connection)
const connectBtn = b.getByRole("button", { name: "Connect MetaMask" });
if (await connectBtn.isVisible({ timeout: 3000 }).catch(() => false)) await connectBtn.click();
await b.waitForSelector("text=Connected on Sepolia", { timeout: 20000 });
await b.waitForSelector("text=Concert ticket", { timeout: 30000 });
await b.getByRole("button", { name: "Approve" }).first().click();
await b.waitForSelector("text=Approved on ENS", { timeout: 120000 });
await a.waitForSelector("text=/Approved by .* → paid/", { timeout: 120000 });
await a.waitForTimeout(600);
await shot(a, "08b-shop-approved-paid");

// 4. History, verify, public log.
const h = await ctx.newPage();
watch(h);
step("history: verify + public log");
await h.goto(`${WEB}/history`, { waitUntil: "networkidle" });
await h.locator("details > summary").first().click(); // rows are collapsed
await h.getByRole("button", { name: "Verify" }).first().click();
await h.waitForSelector("text=Verified ✓ matches HCS", { timeout: 30000 });
await shot(h, "10-history-verified");
await h.getByRole("button", { name: "Public log" }).click();
await h.waitForSelector("text=commitment", { timeout: 30000 });
await shot(h, "11-public-log");

// 5. Trade: a real Uniswap swap on Sepolia, then demo mode (+25% forced) gets blocked.
step("trade: allowed, real Uniswap swap");
await h.goto(`${WEB}/trade`, { waitUntil: "networkidle" });
await h.waitForSelector("text=from Uniswap v3 pool", { timeout: 30000 });
await h.getByRole("button", { name: "Ask my agents" }).click();
await h.waitForSelector("text=Uniswap swap ·", { timeout: 120000 });
await h.waitForTimeout(600);
await shot(h, "12-trade-allow-swap");
step("trade: demo mode, chasing the price");
await h.goto(`${WEB}/trade`, { waitUntil: "networkidle" });
await h.getByLabel(/Demo mode/).check();
await h.waitForSelector("text=Demo mode · +25% forced", { timeout: 30000 });
await h.getByRole("button", { name: "Ask my agents" }).click();
await h.waitForSelector("text=Blocked, saved instead", { timeout: 120000 });
await h.waitForTimeout(600);
await shot(h, "12b-trade-fomo-blocked");

// 6. Phone width.
const m = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await m.addInitScript(() => localStorage.setItem("st.user", "dhruva.secondthought.eth"));
const mp = await m.newPage();
await mp.goto(`${WEB}/shop`, { waitUntil: "networkidle" });
await shot(mp, "13-mobile-shop", false);

console.log(errors.length ? `console errors:\n${errors.join("\n")}` : "no console errors");
await browser.close();
