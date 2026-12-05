# ETHGlobal submission text

**Project name:** SecondThought

**Short description (under 100 characters):**
Every agent protects you from your agent. SecondThought protects you from yourself.
(83 characters)

**Description:**
It is 1 AM. You are tired, the delivery app is open, and ₹800 is one tap away. You know your budget. You order anyway. Budget apps tell you about it next week, with a pie chart.

Every agent protects you from your agent. SecondThought protects you from yourself.

Before money moves, two AI agents with opposite goals argue about it: a Spend agent for your present self and a Save agent for your goal. Then you at 60 speaks: "That ₹800 is ₹66,000 to me at 60." A deterministic rule layer decides, and the AI can only make it stricter, never looser. A small sensible buy goes through. An impulse buy is blocked and the money is swapped into savings. A big one waits until your friend says yes. Still want the blocked one? It is paid after a cooling-off that you can cancel. Impulse trades get the same treatment, using live Uniswap market data.

It meets you where the mistake happens: a Chrome extension at the checkout button, a spoken second thought in your earphones, a cart screenshot, or a Telegram message.

Try it in about a minute, no wallet: https://secondthought-lemon.vercel.app/judge

**How it's made:**
TypeScript monorepo: Next.js web app, Node server, one shared API contract, a plain Manifest V3 extension. Claude Haiku writes the debate and reads cart screenshots, with a template fallback if it is down.

Hedera: allowed buys are HBAR payments; blocked ones are swapped HBAR to USDC on SaucerSwap V2. Every decision is a salted sha256 on the Consensus Service, with no item or merchant on-chain, and anyone can ask the server to recompute it. ENS (Sepolia): every user is a name with spend. and save. agent subnames; rules, rules hash, prompt hash, model and a discipline score are text records read on each decision. Uniswap: mainnet v3 pools give a two-hour TWAP change and volatility; allowed trades run QuoterV2 plus SwapRouter02 on Sepolia with 2% slippage protection.

The hard parts:
1. ENSv2 on Sepolia: the legacy registrar controller is no longer authorised, so we registered through the ENSv2 registrar. Its access control grants one exact text key, but every approval is a new key, so we wrote our own resolver: the friend may write approval records on one name and nothing else, and a role test proves other writes revert. Subnames are ENSIP-10 wildcard records, one transaction per new user.
2. A cooling-off that does not depend on our server: it is a Hedera scheduled transaction with wait_for_expiry, cancelled with ScheduleDelete.
3. Paying exactly once after a friend says yes: the web, the Telegram bot and the poller can all see the same approval, so execution is guarded per request and marked before money moves.
4. Sepolia pool prices are not market prices (ETH read about 47,000 USDC when mainnet was about 1,500), so we read the market on mainnet and execute on Sepolia. Real volatility is usually above our limit, so the tour has a clearly labelled calm-market setting for the demo account only.
5. The agents commit to their own prompt hash on ENS, so you can check which prompt judged you.

Honest limits: testnets only, a simulated shop, custodial demo wallets.

**Tech stack:** TypeScript, Next.js, Node, viem, wagmi, Hedera SDK (transfers, HCS, scheduled transactions), SaucerSwap V2, ENS (ENSv2 registration, custom resolver on Sepolia), Uniswap v3 (pool observe, QuoterV2, SwapRouter02), Telegram Bot API, Chrome Extension (Manifest V3), Web Speech API, Claude Haiku (text and vision), Railway, Vercel.

**Live demo:** https://secondthought-lemon.vercel.app (tour: /judge)
**Repo:** https://github.com/Dhruva-0206/SecondThought
**Video:** (add the link after recording)
**Prizes:** Hedera Smartest DeFi Agent · ENS Best Integration of AI Agents with ENSv2 · Uniswap Foundation Build with Uniswap (FEEDBACK.md)

## Files to upload (`docs/submission/`)
- Logo: `logo.png` (512×512)
- Cover: `cover.png` (1280×720)
- Screenshots, in this order: `1-landing.png`, `2-blocked-and-saved.png`, `3-friend-approves.png`, `4-trade-checked.png`

## Before you press submit (human)
- Add the video link.
- Submit the Uniswap Developer Feedback Form https://developers.uniswap.org/hackathon-feedback with the FEEDBACK.md link.
