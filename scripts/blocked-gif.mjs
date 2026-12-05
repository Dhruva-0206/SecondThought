// node scripts/blocked-gif.mjs [baseUrl] -> records the blocked late-night order on /judge at 390 px, as PNG frames,
// then scripts/gif.py turns them into docs/screenshots/blocked.gif. Sends one real testnet purchase.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const dir = join(tmpdir(), "st-gif");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: CHROME });
const page = await (await browser.newContext({ viewport: { width: 390, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })).newPage();
await page.goto(WEB + "/judge", { waitUntil: "networkidle" });
const step = page.locator('section[aria-label^="Step 2:"]');
// The sticky header would cover the card.
await page.addStyleTag({ content: "header{display:none}" });
const top = () => step.evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 12));
await top();
const frames = [];
const grab = async (ms) => {
  const file = join(dir, `${String(frames.length).padStart(3, "0")}.png`);
  const box = await step.boundingBox();
  await page.screenshot({ path: file, clip: { x: 0, y: Math.max(0, box.y - 12), width: 390, height: 440 } });
  frames.push({ file, ms });
};
await grab(1500);
const t = Date.now();
await page.getByRole("button", { name: "Order at 1 AM" }).click();
const done = step.getByText("Blocked, saved instead");
while (!(await done.isVisible())) {
  if (Date.now() - t > 60000) throw new Error("no verdict in 60 s");
  await top();
  await grab(500);
  await page.waitForTimeout(500);
}
const took = ((Date.now() - t) / 1000).toFixed(1);
await page.waitForTimeout(500);
await top();
await grab(6000);
await browser.close();
writeFileSync(join(dir, "frames.json"), JSON.stringify(frames));
execFileSync("python", ["scripts/gif.py", join(dir, "frames.json"), "docs/screenshots/blocked.gif"], { stdio: "inherit" });
console.log(`blocked in ${took} s`);
