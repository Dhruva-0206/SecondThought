// node scripts/mobile-flow.mjs [baseUrl] -> drives the live demo account in mobile emulation (390x844 @3x, touch):
// calm-market trade (real Uniswap swap), blocked purchase + cooling-off, laptop + judge-mode approval + proof check.
// Writes docs/screenshots/mobile-flow-*.png and prints timings. It sends real testnet transactions.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: CHROME });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(() => localStorage.setItem("st.user", "dhruva.secondthought.eth"));
const shot = (n) => page.screenshot({ path: `docs/screenshots/mobile-flow-${n}.png`, fullPage: true });
const t0 = () => Date.now();
const secs = (t) => ((Date.now() - t) / 1000).toFixed(1) + " s";
const overflow = async (n) => { const w = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); console.log(`${n} overflow px: ${w}`); };

// 1. Trade, calm market
await page.goto(WEB + "/trade", { waitUntil: "networkidle" });
await page.getByLabel("Demo mode").selectOption("calm");
let t = t0();
await page.getByRole("button", { name: "Ask my agents" }).click();
await page.locator('a:has-text("Uniswap swap")').first().waitFor({ timeout: 90000 });
console.log("trade calm: allowed + swap chip in", secs(t));
console.log("swap link:", await page.locator('a:has-text("Uniswap swap")').first().getAttribute("href"));
await overflow("trade result"); await shot("trade-allowed");

// 2. Shop: Zomato blocked, then cooling-off
await page.goto(WEB + "/shop", { waitUntil: "networkidle" });
t = t0();
await page.getByRole("button", { name: "Buy Late-night Zomato order" }).click();
await page.getByText(/Blocked, saved instead/i).first().waitFor({ timeout: 90000 });
console.log("blocked purchase in", secs(t));
await overflow("blocked"); await shot("shop-blocked");
const cool = page.getByRole("button", { name: /Buy anyway after cooling-off/i });
if (await cool.count()) { t = t0(); await cool.click(); await page.getByText(/Cancel, I changed my mind/i).waitFor({ timeout: 60000 }); console.log("cooling-off started in", secs(t)); await shot("shop-cooloff"); }

// 3. Laptop: judge-mode approve, proof
await page.goto(WEB + "/shop", { waitUntil: "networkidle" });
t = t0();
await page.getByRole("button", { name: "Buy Laptop" }).click();
await page.getByRole("button", { name: "Approve as friend" }).waitFor({ timeout: 90000 });
console.log("laptop needs approval in", secs(t));
t = t0();
await page.getByRole("button", { name: "Approve as friend" }).click();
await page.getByText(/Approved by .* → paid/).waitFor({ timeout: 120000 });
console.log("approve to paid in", secs(t));
await page.getByText("Proof · verify this decision").click();
await page.getByRole("button", { name: "Recompute the hash now" }).click();
await page.getByText(/hash on Hedera matches/).waitFor({ timeout: 30000 });
console.log("proof hash matches");
await overflow("laptop"); await shot("shop-approved-proof");
await browser.close();
