# SecondThought

**Every AI agent project protects you from your agent. SecondThought protects you from yourself.**

Two AI agents, a Spend agent and a Save agent, check each purchase and each token trade before it happens. Impulsive spending is blocked and the money moves into your savings goal with a real DeFi action on Hedera. Big purchases need approval from a friend who holds one narrow key, on ENS.

Built for ETHGlobal Agentic Markets 2026 (From Scratch track).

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

## Quick start (dev)
```bash
pnpm install
pnpm mock        # mock API on http://localhost:8787
pnpm typecheck
```

## License
MIT
