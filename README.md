# SecondThought

**Every AI agent project protects you from your agent. SecondThought protects you from yourself.**

Two AI agents, a Spend agent and a Save agent, check each purchase and each token trade before it happens. Impulsive spending is blocked and the money moves into your savings goal with a real DeFi action on Hedera. Big purchases need approval from a friend who holds one narrow key, on ENS.

Built for ETHGlobal Agentic Markets 2026 (From Scratch track).

**Live demo: https://secondthought-lemon.vercel.app** (tap "Try it now with the demo account"). API: https://api-production-fcf5f59c.up.railway.app/health. Testnets only: Hedera testnet and Sepolia. How it is deployed: [`docs/DEPLOY.md`](docs/DEPLOY.md).

> Work in progress. Full plan: [`docs/SPEC.md`](docs/SPEC.md).

## Sections to complete before submission
1. The problem
2. What SecondThought does
3. How it works (purchase flow, trade flow)
4. How the agents decide
5. Partner technology: Hedera, ENS, Uniswap (exact files and lines)
6. Measured results
7. Known limits
8. Setup
9. How we built it with 3 AIs ([AI_USAGE.md](AI_USAGE.md))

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

## Known limits (so far)
- Testnet: demo rates `HBAR_INR_RATE=100` and `ETH_INR_RATE=600000` (INR 1000 is about 0.0017 ETH). Sepolia pool prices are not market prices; the market signal comes from Ethereum mainnet pools.
- Swaps run ETH to USDC, UNI, LINK or DAI from the server wallet (custodial demo). A single swap is capped at 0.005 ETH.
- Volatility is the annualised standard deviation of 15-minute TWAP returns; ETH is often close to the 0.5 rule limit, so a trade can be blocked for volatility on a normal day.

- When the friend approves, the server executes once. Demo caps: 20 HBAR per payment (a larger purchase pays 20 HBAR and says so), 0.005 ETH per swap.

## Quick start (dev)
```bash
pnpm install
pnpm mock        # mock API on http://localhost:8787
pnpm typecheck
```

## License
MIT
