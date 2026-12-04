# Current state (rewrite this file, do not append; max 60 lines)

Updated: Fri 4 Dec 2026, evening IST

## Done / merged
- Repo rules (AGENTS.md, .gitattributes), contract v2 (`shared/types.ts`), mock server (`pnpm mock`, port 8787), CI = typecheck + contract test.
- Hedera testnet: 4 accounts (USER, SPEND_AGENT, SAVE_AGENT, SAVINGS), HCS topic, `pnpm hedera:setup`, `pnpm hedera:topup`.
- Real server (`pnpm server:dev`, port 8788): `/decide`, `/history`, `/stats`, `/approval` (live from ENS), `/verify`, `/log`, with the real engine (#14, #15): rule layer + Spend/Save LLM (stricter only, template fallback).
  - ALLOW = real HBAR payment, BLOCK_AND_SAVE = real SaucerSwap V2 swap HBAR to USDC into SAVINGS (falls back to a plain transfer), NEEDS_APPROVAL = no money moves.
  - Every decision posts an HCS commitment. `GET /verify/:requestId` recomputes it from the private opening; `GET /log` reads the topic.
- Contract v3: `AgentDecision.usdcOut`, `UserStats.savedTotalUsdc`, `VerifyResponse`, `LogEntry` and `/verify`, `/log` are in `shared/types.ts`.
- Contract v5: `rulesVerified`, `POST /users` (`CreateUserRequest/Response`), TxRef kind ENS.
- ENS (#12, #13) on Sepolia: `secondthought.eth` registered via ENSv2 ETHRegistrar, our resolver `0x13529d1c1f7d923d3cc154781f13cd6991a3aab7`, names dhruva / spend.dhruva / save.dhruva / shan; `server/ens/` (setup, names, read, friend, roletest, users); `pnpm ens:setup|ens:roletest|ens:friend`. /decide reads UserRules from ENS and sets `rulesVerified`; /approval reads the friend's record; POST /users is self-serve (custodial).
- Demo: `pnpm demo` (3 decisions, then the friend refuses on ENS) and `pnpm demo:decide`.

## Open / next
- Web app done (`/web`, Next.js + Tailwind + wagmi, `pnpm web:dev`): Setup, Shop, Trade, Friend, History. API base `NEXT_PUBLIC_API_URL` (default http://localhost:8788). Screenshots in `docs/screenshots/`. Contract v6 adds `amountInr` and `item` to AgentDecision.
- Uniswap (#16, #17): `server/uniswap/` (market.ts mainnet pool data, swap.ts Sepolia swap), `GET /market/:token`, Trade page market card + Demo mode, FEEDBACK.md, README section with lines. Contract v7. `pnpm uniswap:check`.
- Execute on approval: `server/src/approval.ts`. First APPROVED poll pays/swaps once (idempotent per requestId), final HCS commitment `<id>:approved`, outcome in `/approval` and `/history`. REFUSED: nothing moves. Contract v8 (`ApprovalOutcome`).
- Next: deploy, README/AI_USAGE (#21), sections 1-4 and 6 of the README.
- #2 ENS check, #3 Uniswap check, #16 / #17 FOMO data + Uniswap swap, #21 docs.

## Key facts for all AIs
- `amount` is always INR. The server converts with `HBAR_INR_RATE` (demo rate 100, a testnet demo rate; list under Known limits).
- ENS: friend key and server key are in .env (SEPOLIA_*); resolver address in SEPOLIA_RESOLVER_ADDRESS; reads cached 30 s (approvals 3 s).
- Max 20 HBAR per transfer or swap. SaucerSwap: router 0.0.1414040, quoter 0.0.1390002, pool 0.0.9283328, USDC 0.0.5449.
- Hedera SDK: `@hiero-ledger/sdk`. Balances come from the mirror node.
- Commits: `type(area): message`, last line `AI-Assisted: ...`, no Co-Authored-By. Branches: `<name>/<issue>-<short-name>`.
- Feedback session tonight 10:30 PM IST: show mock flow + real tx. Deadline: submit by Sun 6 Dec, 6 PM IST.
