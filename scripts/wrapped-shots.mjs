// node scripts/wrapped-shots.mjs [webUrl] -> opens Wrapped for the demo account at 390 px, downloads the PNG.
// Writes docs/screenshots/wow-wrapped-*.png. Read-only: no transactions.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true });
await page.addInitScript(() => localStorage.setItem("st.user", "dhruva.secondthought.eth"));
await page.goto(WEB + "/wrapped", { waitUntil: "networkidle" });
await page.getByRole("link", { name: "Download PNG" }).waitFor({ timeout: 60000 });
const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Download PNG" }).click()]);
console.log("downloaded", download.suggestedFilename());
await download.saveAs("docs/screenshots/wow-wrapped-card.png");
console.log("overflow px:", await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
await page.screenshot({ path: "docs/screenshots/wow-wrapped-page.png" });
await browser.close();
