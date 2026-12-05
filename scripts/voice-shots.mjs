// node scripts/voice-shots.mjs [webUrl] -> 390 px: asks "should I buy ..." through a fake microphone (headless Chrome has none)
// and records what the page speaks. Writes docs/screenshots/wow-voice-*.png. It sends real testnet transactions.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const browser = await chromium.launch({ channel: "chromium" });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.addInitScript(() => {
  localStorage.setItem("st.user", "dhruva.secondthought.eth");
  window.spoken = [];
  const real = speechSynthesis.speak.bind(speechSynthesis);
  speechSynthesis.speak = (u) => { if (u.text) window.spoken.push(u.text); real(u); };
  window.SpeechRecognition = window.webkitSpeechRecognition = class {
    start() { setTimeout(() => { this.onresult({ results: [[{ transcript: "Should I buy a late night Zomato order for 800 rupees?" }]] }); this.onend(); }, 300); }
    stop() {}
  };
});
await page.goto(WEB + "/shop", { waitUntil: "networkidle" });
await page.getByRole("button", { name: /Should I buy this/ }).click();
await page.getByText(/Heard:/).waitFor();
console.log("item:", await page.getByLabel("Item").inputValue(), "| price:", await page.getByLabel("Price in rupees").inputValue());
await page.screenshot({ path: "docs/screenshots/wow-voice-heard.png" });
const t = Date.now();
await page.getByRole("button", { name: "Ask my agents" }).click();
await page.getByRole("button", { name: /Hear it again/ }).waitFor({ timeout: 90000 });
await page.waitForTimeout(1500);
console.log("decision in", ((Date.now() - t) / 1000).toFixed(1), "s");
console.log("spoken:", await page.evaluate(() => window.spoken));
console.log("overflow px:", await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
await page.screenshot({ path: "docs/screenshots/wow-voice-answer.png" });
await browser.close();
