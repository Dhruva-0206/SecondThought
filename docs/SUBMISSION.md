# ETHGlobal submission text

**Project name:** SecondThought

**Short description (max 100 chars):**
AI agents that protect you from your own impulse buys and trades, and save what you don't waste.
(96 chars)

**Description:**
Every agent project protects you from your agent. SecondThought protects you from yourself. People spend and trade on impulse, and budget apps only show a chart after the money is gone. In SecondThought every purchase or token trade first goes to two AI agents with opposite goals: a Spend agent that argues for it and a Save agent that argues against waste, plus a "Future You at 60" voice. A deterministic rule layer makes the decision (limit, late night, impulse category, low budget, repeats, price spike) and the LLM can only make it stricter. It meets you where you shop: a Chrome extension catches Place order / Buy now and shows the verdict over the page, you can ask by voice and hear Future You answer, upload a screenshot of a cart, or message our Telegram bot. Small safe items are paid for real on Hedera. Impulse items are blocked, and the money is swapped from HBAR to USDC savings on SaucerSwap. Big items wait for an accountability friend, who answers by writing one ENS record that only their key may write, or with one tap in Telegram. A blocked purchase can be bought anyway after a cooling-off period, a Hedera scheduled payment the user can cancel. Every decision is a hashed commitment on Hedera HCS that anyone can re-verify, with no item or merchant on-chain. A discipline score and streak are written to the user's ENS name, and a Wrapped card shows what was not spent, with proof links.

**How it's made:**
TypeScript monorepo: a Next.js web app, a Node server, and a shared API contract (`shared/types.ts`). Hedera: the HBAR payments, the SaucerSwap V2 swap into savings, HCS commitments with a salted sha256 and a `/verify` endpoint, and scheduled transactions (wait_for_expiry plus ScheduleDelete) for the cooling-off. ENS on Sepolia: our own resolver under secondthought.eth gives every user a name with spend. and save. agent subnames; rules, rulesHash, promptHash and model are text records read on every decision, and the friend role can write only approval records (a role test proves every other write reverts). New users get names minted self-serve. Uniswap: Ethereum mainnet v3 pools give a TWAP price change and volatility for the "chasing the price" check, and an allowed trade runs a real QuoterV2 plus SwapRouter02 swap on Sepolia with 2% slippage protection. The LLM (Claude Haiku) writes the debate with a template fallback and reads cart screenshots with vision (the user confirms before anything runs). The Chrome extension is plain Manifest V3, voice uses the browser Web Speech API, and each new feature is behind a server flag. Discipline scores are ENS text records the server writes after decisions. A hacky part we like: agents commit to their own prompt hash on ENS, so a judge can check the prompt the agent ran.

**Tech stack:** TypeScript, Next.js, Node, viem, wagmi, Hedera SDK (HTS, HCS, scheduled transactions), SaucerSwap V2, ENS (custom resolver on Sepolia), Uniswap v3 (QuoterV2, SwapRouter02, pool observe), Telegram Bot API, Chrome Extension (Manifest V3), Web Speech API, Claude Haiku (text and vision), Railway, Vercel.

**Live demo:** https://secondthought-lemon.vercel.app
**Repo:** https://github.com/Dhruva-0206/SecondThought
**Video:** (YouTube/Loom link, after recording)
**Prizes:** Hedera Smartest DeFi Agent, ENS Best Integration of AI Agents with ENSv2, Uniswap Build with Uniswap (FEEDBACK.md).
**Human to-do before submit:** Uniswap Developer Feedback Form https://developers.uniswap.org/hackathon-feedback with the FEEDBACK.md link.
