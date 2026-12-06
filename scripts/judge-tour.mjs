// node scripts/judge-tour.mjs [baseUrl] [runs] -> the /judge tour in a fresh 390 px browser each run. Fails on a wrong verdict.
// Sends real testnet transactions. Writes docs/screenshots/judge-*.png (last run) and prints timings and proof links.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const RUNS = Number(process.argv[3] ?? 1);
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const browser = await chromium.launch({ executablePath: CHROME });
let failed = false;

for (let run = 1; run <= RUNS; run++) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const t0 = Date.now();
  const log = (m) => console.log(`run ${run} +${((Date.now() - t0) / 1000).toFixed(1)}s ${m}`);
  const step = (n) => page.locator(`section[aria-label^="Step ${n}:"]`);
  const expect = async (n, text) => step(n).getByText(text).first().waitFor({ timeout: 90000 });
  const overflow = async (where) => {
    const px = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (px > 0) throw new Error(`${where}: ${px}px horizontal overflow`);
  };
  try {
    await page.goto(WEB + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(2000);
    if (run === RUNS) {
      await page.screenshot({ path: "docs/screenshots/judge-landing.png" });
      await page.screenshot({ path: "docs/submission/1-landing.png" });
    }
    await overflow("landing");
    await page.getByRole("link", { name: /Try it in 60 seconds/ }).click();
    await page.getByRole("button", { name: "Buy the coffee" }).click();
    await expect(1, "Allowed");
    log("1 coffee ALLOWED");
    await page.getByRole("button", { name: "Order at 1 AM" }).click();
    await expect(2, "Blocked");
    log("2 food BLOCKED and saved");
    await page.getByRole("button", { name: /Buy the laptop/ }).click();
    await expect(3, "Ask a friend");
    await expect(3, /Approved by the demo friend → paid/);
    log("3 laptop asked the friend, approved and paid");
    await step(4).getByRole("button", { name: /Buy anyway after cooling-off/ }).click();
    await expect(4, /Cooling off\./);
    log("4 cooling-off scheduled");
    await page.getByRole("button", { name: "Try the trade" }).click();
    await step(5).getByRole("button", { name: "Now the calm market" }).or(step(5).getByText("Calm market (demo setting")).first().waitFor({ timeout: 90000 });
    await step(5).locator('a:has-text("Uniswap swap")').first().waitFor({ timeout: 90000 });
    const verdicts = await step(5).getByText(/^(Allowed|Blocked)$/).allInnerTexts();
    // The real market decides the first verdict: blocked while ETH volatility is over 50%, allowed on a calm day. The calm market must always allow.
    if (verdicts.length !== 2 || !/allowed/i.test(verdicts[1])) throw new Error(`trade verdicts: ${verdicts.join(" / ")}`);
    log(`5 trade ${verdicts[0].toUpperCase()} (real market) then ALLOWED (calm), swap sent`);
    await overflow("tour");
    const links = await page.locator("section[aria-label^='Step'] a[target=_blank]").evaluateAll((as) => as.map((a) => `${a.textContent.trim()} ${a.href}`));
    console.log(links.join("\n"));
    if (run === RUNS) {
      await page.addStyleTag({ content: "header{display:none}" }); // the sticky header would cover the cards
      await page.screenshot({ path: "docs/screenshots/judge-tour.png", fullPage: true });
      for (const [n, file] of [[2, "2-blocked-and-saved"], [3, "3-friend-approves"], [5, "4-trade-checked"]]) await step(n).screenshot({ path: `docs/submission/${file}.png` });
    }
    if (errors.length) throw new Error(`page errors: ${errors.join("; ")}`);
  } catch (e) {
    failed = true;
    log(`FAIL ${e.message.split("\n").slice(0, 4).join(" ")}`);
    await page.screenshot({ path: `judge-fail-${run}.png`, fullPage: true }).catch(() => undefined);
    console.log((await step(1).innerText().catch(() => "")) + "\n---\n" + (await page.locator("main").innerText().catch(() => "")).slice(0, 2500));
  }
  await ctx.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
