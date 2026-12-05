// node scripts/extension-shots.mjs [demoPageUrl] [apiUrl] -> loads extension/ in Chromium at 390 px, presses "Place order"
// on the demo shop for a blocked, an allowed and an over-limit cart. Writes docs/screenshots/wow-extension-*.png.
// Needs: npx playwright-core install chromium. It sends real testnet transactions.
import { chromium } from "playwright-core";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const PAGE = process.argv[2] ?? "https://secondthought-lemon.vercel.app/checkout-demo.html";
const API = process.argv[3] ?? "https://api-production-fcf5f59c.up.railway.app";
const ext = resolve("extension");
const ctx = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), "st-ext-")), {
  channel: "chromium",
  viewport: { width: 390, height: 844 },
  args: [`--disable-extensions-except=${ext}`, `--load-extension=${ext}`],
});
const worker = ctx.serviceWorkers()[0] ?? (await ctx.waitForEvent("serviceworker"));
await worker.evaluate((apiUrl) => chrome.storage.sync.set({ apiUrl }), API);
const page = await ctx.newPage();
const shot = (n) => page.screenshot({ path: `docs/screenshots/wow-extension-${n}.png` });
const card = page.locator("secondthought-card");

async function order(item, expected, name) {
  await page.goto(PAGE, { waitUntil: "networkidle" });
  await page.selectOption("#pick", { label: item });
  const t = Date.now();
  await page.getByRole("button", { name: "Place order" }).click();
  await card.getByText(expected, { exact: false }).first().waitFor({ timeout: 90000 });
  console.log(`${name}: ${expected} in ${((Date.now() - t) / 1000).toFixed(1)} s; shop saw the order: ${!!(await page.textContent("#placed"))}`);
  await shot(name);
}

await order("Late-night Zomato order", "Blocked, saved instead", "blocked");
await order("Notebook and pen set", "Allowed", "allowed");
await card.getByRole("button", { name: "Continue to checkout" }).click();
await page.getByText("Order placed").waitFor();
console.log("allowed: Continue replayed the shop's button");
await order("Running sneakers", "Ask your friend", "approval");
await card.getByRole("button", { name: "Approve as demo friend" }).click();
await card.getByText("Your friend approved").waitFor({ timeout: 120000 });
console.log("approval: friend approved, continue offered");
await shot("approved");
await ctx.close();
