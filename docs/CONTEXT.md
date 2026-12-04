# Current state (rewrite this file, do not append; max 60 lines)

Updated: Fri 4 Dec 2026, evening IST

## Done / merged
- Repo skeleton, AGENTS.md, mock server (`pnpm mock`), CI typecheck, templates.
- #23: no Co-Authored-By / AI footers rule. #24: `.gitattributes` (LF), folder ownership is a default, new decisions.
- Issue #1 (Hedera check) closed: Agent Accounts = early access, not used.

## Open PRs
- #25 contract v2 (`contract-change`), NOT merged: waits for the team to read it.
- #26 Hedera accounts, 1 HBAR transfer, HCS topic + first commitment (closes #4, refs #6).

## Issues (all open except #1)
Checks: #1 Hedera (closed), #2 ENS access control, #3 Uniswap testnets.
Hedera (Dhruva): #4 accounts + first transfer, #5 savings + DeFi action, #6 HCS topic + commitments + reader, #7 real endpoints.
Web (Tanishqa): #8 shell + Setup, #9 Shop, #10 Friend, #11 History/stats, #18 Trade, #19 switch to real server, #20 Vercel.
ENS (Tanishqa): #12 names + records, #13 friend role + test.
Agents (Shantanu): #14 rule layer, #15 prompts + LLM, #16 FOMO data, #17 Uniswap swap, #21 README/AI_USAGE/FEEDBACK.

## Plan for the 10:30 PM feedback session
- Show the mock flow (`pnpm mock`) and 1 real Hedera testnet tx: a plain HBAR transfer + one HCS message (`pnpm hedera:setup`, links on HashScan).
- DeFi comes after: SaucerSwap V2 testnet first, own vault contract as fallback.

## Key facts for all AIs
- Mock API: http://localhost:8787 (see `shared/types.ts`).
- `amount` is always INR; the server converts with `HBAR_INR_RATE` (.env). Server owns conversion.
- Chains: Hedera testnet (savings, DeFi, HCS) + Sepolia (ENS, Uniswap).
- Hedera SDK: `@hiero-ledger/sdk`. Balances come from the mirror node.
- Commits: `type(area): message`, last line `AI-Assisted: ...`, no Co-Authored-By. Branches: `<name>/<issue>-<short-name>`.
- Deadline: submit by Sun 6 Dec, 6 PM IST.
