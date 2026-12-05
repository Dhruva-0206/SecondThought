// node scripts/mobile-shots.mjs [baseUrl] -> screenshots of every page in mobile emulation (390x844 @3x, touch) into docs/screenshots/mobile-*.png,
// and a report of any page whose content is wider than the viewport. Read-only: it only opens pages.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const USER = "dhruva.secondthought.eth";
const browser = await chromium.launch({ executablePath: CHROME });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
await page.addInitScript(([k, v]) => localStorage.setItem(k, v), ["st.user", USER]);
let bad = 0;
for (const [name, path] of [["setup", "/"], ["shop", "/shop"], ["trade", "/trade"], ["friend", "/friend"], ["history", "/history"]]) {
  await page.goto(WEB + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(2500);
  const w = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
  const over = w.sw > w.cw;
  if (over) bad++;
  console.log(`${name}: scrollWidth ${w.sw} / ${w.cw} ${over ? "OVERFLOW" : "ok"}`);
  await page.screenshot({ path: `docs/screenshots/mobile-${name}.png`, fullPage: true });
}
await browser.close();
process.exit(bad ? 1 : 0);
