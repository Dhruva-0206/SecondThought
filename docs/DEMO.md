# Demo (mentor session, 10:30 PM IST)

## Commands (PowerShell, from the repo root)
```
pnpm install              # once; also enables the git hooks
pnpm demo                 # tops up USER if < 50 HBAR, starts the server, runs 3 decisions (rules from ENS), the friend refuses on ENS, verifies, prints a table
pnpm ens:roletest         # the friend can write an approval record and NOTHING else (needs the friend key in .env)
pnpm ens:friend <name> <requestId> APPROVED|REFUSED   # friend answers by hand
pnpm server:dev           # real API on :8788 (CORS for WEB_ORIGIN, default http://localhost:3000)
pnpm web:dev              # web app on :3000 (or: pnpm web:build, then pnpm --filter web start)
pnpm web:e2e              # clicks through every page in Chrome, rewrites docs/screenshots (needs server + web running)
pnpm mock                 # optional: mock API on :8787 for the web app
```
Needs `.env` with the Hedera accounts, `HEDERA_TOPIC_ID`, `HEDERA_COMMIT_SALT` and `HBAR_INR_RATE=100` (testnet demo rate). Optional: `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` (+ `LLM_MODEL`) for LLM debates; `pnpm agents:hashes` prints rulesHash and promptHash.

## Show on HashScan (testnet)
- Accounts: USER `0.0.11729770`, SAVINGS `0.0.11729780` (holds USDC), SAVE_AGENT `0.0.11729779`.
- The swap: the DEFI link in the table (SaucerSwap V2 router `0.0.1414040`, HBAR to USDC `0.0.5449`).
- HCS topic `0.0.11729800`: one message per decision, hashes only. `GET /log` shows the same list.

## ENS on Sepolia (all live, resolved with viem / the ENS Universal Resolver)
- Parent `secondthought.eth`, resolver `0x13529d1c1f7d923d3cc154781f13cd6991a3aab7`. Names: `dhruva.secondthought.eth` (user), `spend.dhruva...`, `save.dhruva...`, `shan.secondthought.eth` (friend).
- User records: role, goal, goalAmountInr, monthlyBudget, perPurchaseLimit, friend, rulesHash, hedera.account. Agent records: role, rulesHash, promptHash, model, version, hedera.account + Hedera addr (coin type 0x80000128).
- `/decide` reads the rules from these records and hashes them: `rulesVerified` = hash equals the rulesHash record. Edit a rule on ENS without the hash and it turns false.
- Friend moment: laptop = NEEDS_APPROVAL, `/approval/:id` = PENDING; Shan writes `secondthought.approval.<id> = REFUSED` on ENS; `/approval` = REFUSED. Then `pnpm ens:roletest`: every other write (rulesHash, limit, addr, owner, resolver) reverts.
- Any visitor: `POST /users {"name":"alice"}` mints alice.secondthought.eth + spend./save. in one tx (about 11 s), no wallet.

## Friend approves, the server pays
- When Shan approves on ENS, the first `/approval/:id` poll (or `/history`) pays once: PURCHASE = HBAR payment USER to merchant stand-in, TRADE = the Uniswap swap. Then a final HCS commitment (`/verify/<id>:approved`). Refused: nothing moves.
- Demo caps: 20 HBAR per payment (a ₹20,000 laptop pays 20 HBAR and says so), 0.005 ETH per swap.

## Uniswap trade guard (Trade page)
- Market card: real Uniswap v3 mainnet pool data (price, 2h change, volatility, pool link). Allowed trade = a real Uniswap swap on Sepolia (ETH to LINK/UNI/USDC/DAI, cap 0.005 ETH).
- Chasing-the-price demo: tick **Demo mode** (or start the server with `DEMO_FOMO=on`): +25% is forced, labelled in the UI, the trade is blocked and the money is saved on Hedera.
- `pnpm uniswap:check` verifies the Uniswap addresses and pools on-chain. Needs `ETH_INR_RATE=600000` in `.env`.

## 2-minute talk track
1. (0:00) "Every agent protects you from your agent. SecondThought protects you from yourself."
2. (0:15) Two agents, Spend and Save. A rule layer sets the decision (limit, impulse items, late night, low budget, repeats, price spike). An LLM writes the debate and can only make it stricter; with no LLM key we use templates.
3. (0:30) Coffee, ₹250: ALLOW. A real HBAR payment, HashScan link.
4. (0:50) Late-night Zomato, ₹800: BLOCK_AND_SAVE. The HBAR (0.8 at the live rate) is swapped on SaucerSwap V2 into USDC in the SAVINGS account. Show the swap and the USDC balance.
5. (1:15) Laptop, ₹20000: NEEDS_APPROVAL. Nothing moves; the friend must answer on ENS. Shan refuses, then fails to touch any other record (`pnpm ens:roletest`).
6. (1:30) Every decision posts a hashed commitment to HCS. The log has no item or merchant. `/verify` recomputes the hash from our private opening: verified = yes.
7. (1:50) Questions for the mentors: Agent Accounts access, HCS audit-trail scoring, is a DEX swap a valid DeFi action?
Limits to say out loud (Known limits): testnet, demo rate 1000 INR per HBAR on the live site, simulated shop; ENS users are custodial (the server pays gas and owns the names, no wallet or login); the friend role is our own resolver, not ENSv2 roles; all visitors share the demo Hedera accounts; POST /users is rate-limited to 5 per hour per IP.
