// node scripts/ui-shots.mjs [baseUrl] -> a screenshot of every page at 390 px into docs/screenshots/ui-*.png, and the overflow check.
// Sends one real testnet purchase (the blocked late-night order on Shop).
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: CHROME });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(() => localStorage.setItem("st.user", "dhruva.secondthought.eth"));
let bad = 0;
const shot = async (name, full = false) => {
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (over > 0) bad++;
  console.log(`${name}: overflow ${over}px`);
  await page.screenshot({ path: `docs/screenshots/ui-${name}.png`, fullPage: full });
};
const open = async (path, wait = 2500) => { await page.goto(WEB + path, { waitUntil: "networkidle" }); await page.waitForTimeout(wait); };

await page.goto(WEB + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await shot("landing-1-order");
await page.waitForTimeout(1500);
await shot("landing-2-stopped");
await page.waitForTimeout(3500);
await shot("landing", true);
await open("/shop");
await shot("shop");
await page.getByRole("button", { name: "Buy Late-night Zomato order" }).click();
await page.waitForTimeout(1800);
await shot("shop-thinking");
await page.getByText("Blocked", { exact: true }).first().waitFor({ timeout: 90000 });
await page.waitForTimeout(2600);
await shot("shop-blocked");
await page.getByText("Why?").click();
await page.getByText("Proof", { exact: true }).click();
await page.waitForTimeout(400);
await shot("shop-blocked-open", true);
await open("/trade");
await shot("trade", true);
await open("/friend");
await shot("friend", true);
await open("/history");
await shot("history", true);
await open("/wrapped", 4000);
await shot("wrapped", true);
await open("/ens?name=dhruva.secondthought.eth", 5000);
await shot("ens", true);
await open("/judge", 1000);
await shot("judge", true);
await browser.close();
process.exit(bad ? 1 : 0);
