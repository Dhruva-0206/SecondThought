# Current state (rewrite this file, do not append; max 60 lines)

Updated: Sat 5 Dec 2026, IST

## Done / merged
- Repo rules (AGENTS.md), contract v11 (`shared/types.ts`), mock server (`pnpm mock`, port 8787), CI = typecheck + tests + contract test + web build.
- Hedera testnet: 4 accounts (USER, SPEND_AGENT, SAVE_AGENT, SAVINGS), HCS topic, `pnpm hedera:setup`, `pnpm hedera:topup`.
- Real server (`pnpm server:dev`, port 8788): `/decide`, `/history`, `/stats`, `/approval`, `/verify`, `/log`, `/users`, `/market`, `/cooloff`.
  - Engine: rule layer + Spend/Save LLM (claude-haiku-5-5, stricter only, template fallback).
  - ALLOW = real HBAR payment; BLOCK_AND_SAVE = SaucerSwap V2 swap HBAR to USDC into SAVINGS (falls back to a plain transfer); NEEDS_APPROVAL = nothing moves until the friend answers.
  - Every decision posts an HCS commitment; `/verify/:requestId` recomputes it.
  - Auto top-up: before any USER payment, if USER < 30 HBAR the operator refills it to 100 (20 HBAR steps, `server/hedera/funds.ts`).
- ENS on Sepolia: `secondthought.eth`, our resolver, names dhruva / spend.dhruva / save.dhruva (rules + promptHash, all current) and shan (friend). POST /users mints self-serve users.
- Execute on approval (`server/src/approval.ts`): the first APPROVED read pays/swaps once, writes `<id>:approved` to HCS.
- Web (`pnpm web:dev`): Setup, Shop, Trade, Friend, History; UX pass merged.
- Uniswap: mainnet pool data for the FOMO check, Sepolia swaps (max 0.005 ETH).

## New features (Dec 5)
- Telegram friend approval (`server/telegram/`): NEEDS_APPROVAL sends the friend a message with Approve / Refuse. A tap writes the answer to ENS with the friend key, then runs execute-on-approval. If the payment only succeeds on a later retry (web poll or /history), the bot edits the same message to show the final result. Env: TELEGRAM_BOT_TOKEN, TELEGRAM_FRIEND_CHAT_ID (or /start).
- Future You: a third bubble "Future you · at 60": amount × 1.12^(60 − age), one line from the LLM with a template fallback. Part of promptHash (`server/agents/future.ts`, prompts/future.md).
- Cooling-off: on a blocked purchase, "Buy anyway after cooling-off" creates a Hedera scheduled payment (wait_for_expiry, COOLOFF_SECONDS, default 86400, demo 120). Countdown, HashScan link, "Cancel, I changed my mind" (ScheduleDelete). Start/cancel logged on HCS. The saved USDC stays locked; buying anyway pays from the wallet.

## Overnight pass (Dec 5, branch shantanu/overnight)
- Proof panel on every decision (HCS commitment, ENS, tx links, "Recompute the hash now"): `web/components/ProofPanel.tsx`.
- Live stats strip on the landing page, from public `GET /stats` (counts only).
- Judge mode: `POST /demo/friend/:requestId/APPROVED|REFUSED` answers as the friend for the DEMO account only (`DEMO_USER`, default dhruva.secondthought.eth); buttons show in NextStep. Real ENS write, then the normal execute-on-approval.
- Judge-mode calm market (`demoCalm`, demo account only) gives an allowed Uniswap swap; `POST /mcp` read-only MCP; `agent.mcp` ENS record.
- ENS agent-card records on spend./save.dhruva (`pnpm ens:agentcard`): description, url, agent.endpoint, agent.verify, agent.payment.
- Docs: README rewritten, AI_USAGE, WIN-PLAN, VIDEO-SCRIPT, SUBMISSION, OVERNIGHT-REPORT. shared/types.ts untouched (contract v11).

## Open / next (humans)
- Deployed: web https://secondthought-lemon.vercel.app (Vercel), API https://api-production-fcf5f59c.up.railway.app (Railway, COOLOFF_SECONDS=120). The Telegram bot runs on Railway: keep TELEGRAM_BOT_TOKEN empty locally. Steps: docs/DEPLOY.md.
- Record the video (docs/VIDEO-SCRIPT.md), submit the Uniswap feedback form, paste docs/SUBMISSION.md into the ETHGlobal form, tap through Telegram approval once.

## Key facts for all AIs
- `amount` is always INR. Server converts with `HBAR_INR_RATE` (demo rate 100).
- Max 20 HBAR per payment, 0.005 ETH per swap. Keep these caps.
- `pnpm ens:refresh <user>` after a prompt or rules change, only for names with role=user.
- `pnpm web:build` breaks a running `web:dev` (shared `.next`): stop dev, delete web/.next, restart.
- Hedera SDK: `@hiero-ledger/sdk`. Balances come from the mirror node.
- Commits: `type(area): message`, last line `AI-Assisted: ...`, no Co-Authored-By. Never commit .env.
- Deadline: submit by Sun 6 Dec, 6 PM IST.
