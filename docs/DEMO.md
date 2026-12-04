# Demo (mentor session, 10:30 PM IST)

## Commands (PowerShell, from the repo root)
```
pnpm install              # once; also enables the git hooks
pnpm demo                 # tops up USER if < 50 HBAR, starts the server, runs 3 decisions, verifies, prints a table
pnpm mock                 # optional: mock API on :8787 for the web app
pnpm server:dev           # real API on :8788 (then: curl localhost:8788/log)
```
Needs `.env` with the Hedera accounts, `HEDERA_TOPIC_ID`, `HEDERA_COMMIT_SALT` and `HBAR_INR_RATE=100` (testnet demo rate). Optional: `ANTHROPIC_API_KEY` or `OPENAI_API_KEY` (+ `LLM_MODEL`) for LLM debates; `pnpm agents:hashes` prints rulesHash and promptHash.

## Show on HashScan (testnet)
- Accounts: USER `0.0.11729770`, SAVINGS `0.0.11729780` (holds USDC), SAVE_AGENT `0.0.11729779`.
- The swap: the DEFI link in the table (SaucerSwap V2 router `0.0.1414040`, HBAR to USDC `0.0.5449`).
- HCS topic `0.0.11729800`: one message per decision, hashes only. `GET /log` shows the same list.

## 2-minute talk track
1. (0:00) "Every AI agent project protects you from your agent. SecondThought protects you from yourself."
2. (0:15) Two agents, Spend and Save. A rule layer sets the decision (limit, impulse items, late night, low budget, repeats, price spike). An LLM writes the debate and can only make it stricter; with no LLM key we use templates.
3. (0:30) Coffee, ₹250: ALLOW. A real HBAR payment, HashScan link.
4. (0:50) Late-night Zomato, ₹800: BLOCK_AND_SAVE. The 8 HBAR is swapped on SaucerSwap V2 into USDC in the SAVINGS account. Show the swap and the USDC balance.
5. (1:15) Laptop, ₹20000: NEEDS_APPROVAL. Nothing moves; a friend must approve (ENS record, next).
6. (1:30) Every decision posts a hashed commitment to HCS. The log has no item or merchant. `/verify` recomputes the hash from our private opening: verified = yes.
7. (1:50) Questions for the mentors: Agent Accounts access, HCS audit-trail scoring, is a DEX swap a valid DeFi action?
Limits to say out loud: testnet, demo rate 100 INR per HBAR, simulated shop, ENS and friend approval not live yet (demo rules come from a config file).
