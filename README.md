# SecondThought

**Every agent project protects you from your agent. SecondThought protects you from yourself.**

Two AI agents, a Spend agent and a Save agent, argue over every purchase and token trade before it happens. Impulse spending is blocked and the money is swapped into savings on Hedera. Big purchases wait for an accountability friend who holds one narrow key on ENS.

Built for ETHGlobal Agentic Markets 2026 (From Scratch). Testnets only: Hedera testnet and Sepolia.

**Live: https://secondthought-lemon.vercel.app** · API: https://api-production-fcf5f59c.up.railway.app/health · Demo script: [`docs/VIDEO-SCRIPT.md`](docs/VIDEO-SCRIPT.md) · AI use: [`AI_USAGE.md`](AI_USAGE.md)

## 60-second judge guide (no wallet, no sign-up)
1. Open the live link, look at the live stats strip, tap **Try it now with the demo account**.
2. **Shop**: buy the Coffee. The agents debate and a real HBAR payment goes out (HashScan chip).
3. Buy the **Late-night Zomato order**: blocked, and the money is swapped HBAR to USDC on SaucerSwap into savings. Open **Proof · verify this decision** and tap *Recompute the hash now*: the commitment on Hedera HCS matches.
4. On the blocked card tap **Buy anyway after cooling-off**: a Hedera scheduled payment fires in 120 s unless you cancel.
5. Buy the **Laptop**: it needs approval. In the judge box tap **Approve as friend**: a real ENS write signed by the friend key, then the server pays once (about 15 s).
6. **Trade**: tick Demo mode to see "chasing the price" blocked using Uniswap mainnet pool data. A calm, allowed trade runs a real Uniswap swap on Sepolia.
7. **History** and **Friend** show everything; the Friend page signs with MetaMask and can write nothing but approvals.

## Architecture
```mermaid
flowchart LR
  W[Web: Next.js] --> S[Server: Node/TS]
  S --> E[Engine: rule layer + Spend / Save / Future You LLM]
  S -->|read rules, prompt hashes, approvals| ENS[(ENS on Sepolia: secondthought.eth)]
  S -->|HBAR pay, SaucerSwap, schedule, HCS commitment| H[(Hedera testnet)]
  S -->|pool data| UM[(Uniswap v3 mainnet, read-only)]
  S -->|swap| US[(Uniswap v3 Sepolia)]
  F[Friend: MetaMask or Telegram] -->|write approval record, only key allowed| ENS
  T[Telegram bot] --> F
```
Decision: a deterministic rule layer sets ALLOW / BLOCK_AND_SAVE / NEEDS_APPROVAL (limit, late night, impulse category, budget, repeats, price spike, volatility, trade frequency). The LLM (Claude Haiku, template fallback) writes the debate and may only make the decision stricter. Rules and the prompt hash are read from ENS on every decision; `rulesVerified` says the rules hash matches the record.

## Prizes: what we used and where
### Hedera: Smartest DeFi Agent
- DeFi action: SaucerSwap V2 HBAR to USDC swap into the savings account, [`server/hedera/saucerswap.ts`](server/hedera/saucerswap.ts) (`swapHbarForUsdc`), called from [`server/src/decide.ts`](server/src/decide.ts).
- Guardrails: 20 HBAR cap per payment ([`server/hedera/client.ts`](server/hedera/client.ts) `assertWithinCap`), friend approval, cooling-off.
- Audit trail: one salted sha256 commitment per decision on HCS, [`server/hedera/hcs.ts`](server/hedera/hcs.ts); `GET /verify/:id` recomputes it ([`server/src/verify.ts`](server/src/verify.ts)). No item or merchant is on-chain.
- Cooling-off: scheduled transaction with wait_for_expiry and ScheduleDelete, [`server/hedera/schedule.ts`](server/hedera/schedule.ts), [`server/src/cooloff.ts`](server/src/cooloff.ts).
- Multiple agents: Spend, Save and Future You, [`server/agents/`](server/agents/). Live data: Uniswap mainnet pools feed the decision.
- Not done: x402, ERC-8004 / HCS-14 identity (agent identity is on ENS).
### ENS: AI Agents with ENSv2
- Our resolver under `secondthought.eth` on Sepolia ([`contracts/SecondThoughtResolver.sol`](contracts/SecondThoughtResolver.sol)). Each user gets `name`, `spend.name`, `save.name`; `POST /users` mints them self-serve, [`server/ens/users.ts`](server/ens/users.ts).
- Rules, `rulesHash`, `promptHash` and `model` are ENS text records the server reads on every decision, [`server/ens/read.ts`](server/ens/read.ts). Change a rule on ENS without its hash and `rulesVerified` turns false.
- Delegated rights: the friend key can write approval records and nothing else. `pnpm ens:roletest` shows every other write reverts. Friend writes: [`server/ens/friend.ts`](server/ens/friend.ts), web Friend page, Telegram bot.
- Discovery: agent names publish `description`, `url`, `agent.endpoint`, `agent.verify`, `agent.payment` records, [`server/ens/agentcard.ts`](server/ens/agentcard.ts).
- Not done: Mainnet names, EAC-style ENSv2 contracts (we use our own resolver).
### Uniswap: Build with Uniswap
See the next section and [`FEEDBACK.md`](FEEDBACK.md).

## Uniswap (exact files and lines)
Two real integrations, no v4 hook. Feedback for the prize is in [FEEDBACK.md](FEEDBACK.md).

**1. Pool data as a decision input (Ethereum mainnet, read-only, Uniswap v3 pools)**
- [`server/uniswap/market.ts` L7-L10](server/uniswap/market.ts#L7-L10): pool ABI (`slot0`, `observe`).
- [L21-L25](server/uniswap/market.ts#L21-L25): the three pools (USDC/WETH 0.05%, UNI/WETH 0.3%, LINK/WETH 0.3%), checked on-chain with `pnpm uniswap:check`.
- [L38-L53](server/uniswap/market.ts#L38-L53): TWAP series to 2-hour price change and annualised volatility. Unit tests: [`market.test.ts`](server/uniswap/market.test.ts).
- [L58-L77](server/uniswap/market.ts#L58-L77): the on-chain reads. [L82-L102](server/uniswap/market.ts#L82-L102): 60 s cache, fallback to the last cached value, then "no signal".
- [`server/src/decide.ts` L63-L73](server/src/decide.ts#L63-L73): the numbers go into `DecisionContext` (`priceChangePct`, `volatility`); the rule layer flags `PRICE_SPIKE` and `HIGH_VOLATILITY`, and the agents quote them.

**2. The swap (Sepolia, official Uniswap v3 deployments)**
- [`server/uniswap/swap.ts` L8-L13](server/uniswap/swap.ts#L8-L13): Factory, SwapRouter02, QuoterV2, WETH9 addresses.
- [L55-L59](server/uniswap/swap.ts#L55-L59): QuoterV2 `quoteExactInputSingle`. [L60](server/uniswap/swap.ts#L60): `amountOutMinimum` = quote minus 2%.
- [L64-L67](server/uniswap/swap.ts#L64-L67): SwapRouter02 `exactInputSingle` with ETH as `msg.value`. Cap: 0.005 ETH per swap ([L23](server/uniswap/swap.ts#L23)).
- [`server/src/decide.ts` L81-L90](server/src/decide.ts#L81-L90): an allowed trade runs the swap; a failed swap is reported in the response, never thrown.

**Demo mode:** the Trade page has a checkbox (and the server env `DEMO_FOMO=on`) that forces a +25% 2-hour price change so "chasing the price, blocked" can be shown on demand. It is labelled "Demo mode" in the UI and in the response (`market.demo`). Everything else is real data.

## Measured results (live, 5 Dec 2026, from the Railway API)
| Action | Time |
|---|---|
| Coffee, ALLOW with a real HBAR payment | 4.7 s |
| Blocked purchase with SaucerSwap swap into savings | 5.8 to 9.5 s |
| Blocked trade (Demo mode) with swap into savings | 7.5 s |
| Over-limit purchase, NEEDS_APPROVAL and HCS commitment | 6.5 to 6.9 s |
| Demo friend approve, ENS write then payment | 15.2 s live (9.3 s local) |
| Start cooling-off (ScheduleCreate) | 2.0 s |
| Unit tests | 58 pass |

## Known limits
- Testnets only. Demo rates `HBAR_INR_RATE=100`, `ETH_INR_RATE=600000`. Caps: 20 HBAR per payment (a bigger purchase pays 20 HBAR and says so), 0.005 ETH per swap.
- Sepolia pool prices are not market prices; the market signal comes from Ethereum mainnet pools. ETH volatility sits near the 0.5 rule limit, so a trade can be blocked on a normal day, and repeated trades hit the weekly trade-frequency rule.
- The server holds the demo keys (custodial). Judge mode lets anyone answer as the friend for the demo account only; other accounts need the real friend key, MetaMask or Telegram.
- The LLM only makes decisions stricter; without a key we use templates.

## Setup
```bash
pnpm install
cp .env.example .env     # fill in Hedera accounts, keys, RPC (never commit .env)
pnpm server:dev          # API on :8788
pnpm web:dev             # web on :3000
pnpm typecheck && pnpm test
```
Deploy steps: [`docs/DEPLOY.md`](docs/DEPLOY.md). Plan and decisions: [`docs/SPEC.md`](docs/SPEC.md), [`docs/DECISIONS.md`](docs/DECISIONS.md), [`docs/WIN-PLAN.md`](docs/WIN-PLAN.md).

## License
MIT
