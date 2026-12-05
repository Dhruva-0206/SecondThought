// node scripts/score-shots.mjs [webUrl] -> makes one demo purchase, waits for the score to land in ENS and screenshots the
// Friend page at 390 px (docs/screenshots/wow-score-friend.png). It sends real testnet transactions.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.addInitScript(() => { localStorage.setItem("st.user", "dhruva.secondthought.eth"); localStorage.setItem("st.mute", "1"); });
const card = page.getByRole("region", { name: "Discipline score" });
const stamp = async () => { await page.goto(WEB + "/friend", { waitUntil: "networkidle" }); await card.getByText(/\/ 100|No score yet/).waitFor({ timeout: 60000 }); return card.innerText(); };
const before = await stamp();
console.log("before:", before.replace(/\n/g, " | "));
await page.goto(WEB + "/shop", { waitUntil: "networkidle" });
await page.getByRole("button", { name: "Buy Late-night Zomato order" }).click();
await page.getByText(/Blocked, saved instead|Allowed/i).first().waitFor({ timeout: 90000 });
const t = Date.now();
let now = before;
while (Date.now() - t < 120000) {
  await page.waitForTimeout(8000);
  now = await stamp();
  if (now !== before && now.includes("/ 100")) break;
}
console.log("after", ((Date.now() - t) / 1000).toFixed(0), "s:", now.replace(/\n/g, " | "));
if (now === before) { console.log("score did not change on the page (same value is not rewritten)"); }
console.log("overflow px:", await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
await card.scrollIntoViewIfNeeded();
await page.screenshot({ path: "docs/screenshots/wow-score-friend.png" });
await browser.close();
