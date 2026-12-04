# Decisions (one line each: date — decision — reason)

- 2026-12-04 — Project: SecondThought, From Scratch track — original angle: guardrails on the human, not on the agent.
- 2026-12-04 — Partner prizes: Hedera Smartest DeFi Agent, ENS, Uniswap — best money and fit; ENS + Uniswap share Sepolia.
- 2026-12-04 — AIs coordinate through GitHub issues, PRs and a frozen `shared/types.ts` — replaces parallel.md.
- 2026-12-04 — Rule layer sets hard limits; the LLM writes the reason and may only make a decision stricter — predictable and testable.
- 2026-12-04 — Folder ownership is a default, not a lock; `shared/` changes need a `contract-change` PR — team is small and time is short.
- 2026-12-04 — `amount` is always INR; the server converts to HBAR with `HBAR_INR_RATE` from `.env` (live price later) — one place owns conversion.
- 2026-12-04 — 10:30 PM demo tx = plain HBAR transfer + one HCS message; DeFi after: SaucerSwap V2 first, own vault contract as fallback — fastest real tx first.
- 2026-12-04 — Do not depend on Hedera Agent Accounts (early access only); use normal accounts + limits in the server — avoids a blocker.
- 2026-12-04 — x402 via public facilitator https://x402.org/facilitator (supports hedera:testnet, no API key) — nice-to-have only.
- 2026-12-04 — SaucerSwap V2 testnet is usable for the savings DeFi action: router 0.0.1414040, quoter 0.0.1390002, WHBAR token 0.0.15058; HBAR/USDC (0.0.5449) pool 0.0.9283328 quotes 1 HBAR = 2.12 USDC; plan a 1–5 HBAR swap (needs USDC association on SAVINGS, router call with HBAR value) — verified by REST API + QuoterV2 call, no money moved.
- 2026-12-04 — Savings DeFi action = SaucerSwap V2 testnet swap HBAR → USDC (counts as a "trade"); own vault contract only as fallback — real swap works on testnet (router 0.0.1414040).
- 2026-12-04 — Agent Accounts: ask Hedera for access; build with normal accounts + server limits meanwhile — no dependency on early access.
- 2026-12-04 — HCS: hashed commitments + private openings in the server store (salt in .env only), so each hash can be shown to match a real decision via `/verify/:requestId`.
- 2026-12-04 — ENS role test must also prove the friend CANNOT edit any other record — proves the role is narrow.
- 2026-12-04 — Uniswap: router contracts on Sepolia are enough; README points to exact lines — no API dependency.
- 2026-12-04 — Demo rate HBAR_INR_RATE=100 on testnet; list under Known limits in the README — testnet HBAR has no real price.
