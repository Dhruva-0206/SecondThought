# Current state (rewrite this file, do not append; max 60 lines)

Updated: Fri 4 Dec 2026, evening IST

## Done / merged
- Repo rules (AGENTS.md, .gitattributes), contract v2 (`shared/types.ts`), mock server (`pnpm mock`, port 8787), CI = typecheck + contract test.
- Hedera testnet: 4 accounts (USER, SPEND_AGENT, SAVE_AGENT, SAVINGS), HCS topic, `pnpm hedera:setup`, `pnpm hedera:topup`.
- Real server (`pnpm server:dev`, port 8788): `/decide`, `/history`, `/stats`, `/approval` (always PENDING), `/verify`, `/log`, with the real engine (#14, #15): rule layer + Spend/Save LLM (stricter only, template fallback).
  - ALLOW = real HBAR payment, BLOCK_AND_SAVE = real SaucerSwap V2 swap HBAR to USDC into SAVINGS (falls back to a plain transfer), NEEDS_APPROVAL = no money moves.
  - Every decision posts an HCS commitment. `GET /verify/:requestId` recomputes it from the private opening; `GET /log` reads the topic.
- Contract v3: `AgentDecision.usdcOut`, `UserStats.savedTotalUsdc`, `VerifyResponse`, `LogEntry` and `/verify`, `/log` are in `shared/types.ts`.
- Demo: `pnpm demo:decide` (coffee 250, Zomato 800, laptop 20000 INR).

## Open / next
- ENS values to set (#12): rulesHash and promptHash from `pnpm agents:hashes`.
- #12 / #13 ENS names, friend role, approval record: `/approval/:id` must read `secondthought.approval.<requestId>`.
- #8 to #11, #18 to #20 web app (Tanishqa): point `NEXT_PUBLIC_API_URL` to http://localhost:8788.
- #2 ENS check, #3 Uniswap check, #16 / #17 FOMO data + Uniswap swap, #21 docs.

## Key facts for all AIs
- `amount` is always INR. The server converts with `HBAR_INR_RATE` (demo rate 100, a testnet demo rate; list under Known limits).
- Max 20 HBAR per transfer or swap. SaucerSwap: router 0.0.1414040, quoter 0.0.1390002, pool 0.0.9283328, USDC 0.0.5449.
- Hedera SDK: `@hiero-ledger/sdk`. Balances come from the mirror node.
- Commits: `type(area): message`, last line `AI-Assisted: ...`, no Co-Authored-By. Branches: `<name>/<issue>-<short-name>`.
- Feedback session tonight 10:30 PM IST: show mock flow + real tx. Deadline: submit by Sun 6 Dec, 6 PM IST.
