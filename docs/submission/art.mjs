// node docs/submission/art.mjs -> logo.png (512x512) and cover.png (1280x720), made to read at thumbnail size.
import { chromium } from "playwright-core";

const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const mark = (bg, fg) =>
  `<svg viewBox="0 0 32 32" width="100%" height="100%"><rect width="32" height="32" fill="${bg}"/><path d="M9 21c2 3 12 3 14-1 1-4-5-4-8-5-3-1-3-5 0-6 3-1 6 0 7 2" fill="none" stroke="${fg}" stroke-width="4.2" stroke-linecap="round"/></svg>`;
const logo = `<body style="margin:0;width:512px;height:512px">${mark("#34d399", "#0a0e16")}</body>`;
const cover = `<body style="margin:0;width:1280px;height:720px;background:#0a0e16;color:#e6ebf5;font-family:'Segoe UI',system-ui,sans-serif;display:flex;flex-direction:column;justify-content:center;padding:0 80px;box-sizing:border-box">
<div style="display:flex;align-items:center;gap:24px;font-size:56px;font-weight:800">
  <div style="width:88px;height:88px;border-radius:20px;overflow:hidden">${mark("#34d399", "#0a0e16")}</div>Second<span style="color:#34d399;margin-left:-24px">Thought</span></div>
<div style="font-size:132px;font-weight:900;line-height:1.08;margin-top:44px;letter-spacing:-3px">₹800 now =<br><span style="color:#34d399">₹66,000 at 60</span></div>
<div style="font-size:40px;font-weight:600;margin-top:40px;color:#8b97ad">Every agent protects you from your agent.</div>
<div style="font-size:50px;font-weight:800;margin-top:6px">SecondThought protects you from <span style="color:#fbbf24">yourself.</span></div>
</body>`;

const browser = await chromium.launch({ executablePath: CHROME });
for (const [name, html, width, height] of [["logo", logo, 512, 512], ["cover", cover, 1280, 720]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.setContent(`<!doctype html><meta charset="utf-8">${html}`);
  await page.screenshot({ path: `docs/submission/${name}.png` });
}
await browser.close();
