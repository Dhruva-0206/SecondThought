// node scripts/cart-shots.mjs [webUrl] -> draws a pretend food cart, uploads its screenshot on Shop at 390 px and asks the agents.
// Writes docs/screenshots/wow-cart-*.png. It sends real testnet transactions.
import { chromium } from "playwright-core";

const WEB = process.argv[2] ?? "https://secondthought-lemon.vercel.app";
const browser = await chromium.launch({ channel: "chromium" });
const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };

const cart = await browser.newPage(phone);
const row = (a, b, s = "") => `<div style="display:flex;justify-content:space-between;padding:6px 0;${s}"><span>${a}</span><span>${b}</span></div>`;
await cart.setContent(`<body style="font:16px system-ui;margin:20px"><h2>FoodDash · Your cart</h2><p>Midnight Biryani House</p>
${row("2 × Chicken biryani", "₹560")}${row("1 × Chocolate shake", "₹180")}${row("Delivery + taxes", "₹146")}${row("Coupon MIDNIGHT50", "−₹50")}
<hr>${row("To Pay", "₹836", "font-weight:800;font-size:20px")}<button style="width:100%;padding:14px;background:#e23744;color:#fff;border:0;border-radius:8px">Place order</button></body>`);
const picture = await cart.screenshot();
await cart.screenshot({ path: "docs/screenshots/wow-cart-input.png", clip: { x: 0, y: 0, width: 390, height: 360 } });

const page = await browser.newPage(phone);
await page.addInitScript(() => { localStorage.setItem("st.user", "dhruva.secondthought.eth"); localStorage.setItem("st.mute", "1"); });
await page.goto(WEB + "/shop", { waitUntil: "networkidle" });
let t = Date.now();
await page.getByLabel("Upload a cart screenshot").setInputFiles({ name: "cart.png", mimeType: "image/png", buffer: picture });
await page.getByLabel("Item in the cart").waitFor({ timeout: 45000 });
console.log("read in", ((Date.now() - t) / 1000).toFixed(1), "s:", await page.getByLabel("Item in the cart").inputValue(), "| ₹", await page.getByLabel("Cart total in rupees").inputValue());
await page.screenshot({ path: "docs/screenshots/wow-cart-read.png" });
t = Date.now();
await page.getByRole("button", { name: "Ask my agents" }).click();
const verdict = page.getByText(/^(Allowed|Blocked, saved instead|Needs approval)$/i).first();
await verdict.waitFor({ timeout: 90000 });
console.log("decision:", await verdict.textContent(), "in", ((Date.now() - t) / 1000).toFixed(1), "s");
console.log("overflow px:", await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth));
await page.waitForTimeout(800);
await page.screenshot({ path: "docs/screenshots/wow-cart-decision.png" });
await browser.close();
