# Current state (rewrite this file, do not append; max 60 lines)

Updated: Sun 6 Dec 2026, IST. Deadline: submit by Sun 6 Dec, 5:30 PM IST (internal target).
Last merged PR: #68.

## Live
- FEATURE FREEZE since 6 Dec: only clarity, polish and fixes.
- Judge tour `/judge` (5 steps, demo account) and `/ens?name=` (live ENS records; the ENS manager app does not list our wildcard subnames).
- Demo account: weekly and monthly counts start clean for every visitor; its score write waits 60 s. Live env: HBAR_INR_RATE=1000, DECIDE_PER_IP_PER_HOUR=60, DECIDE_PER_DAY=1000.
- Submission pack: `docs/SUBMISSION.md`, `docs/submission/`, `docs/VIDEO-SCRIPT.md`, `docs/JUDGE-QA.md`. Tour test: `node scripts/judge-tour.mjs [url] [runs]`.
- Web https://secondthought-lemon.vercel.app (Vercel), API https://api-production-fcf5f59c.up.railway.app (Railway, volume /data, COOLOFF_SECONDS=120).
- Contract v14 (`shared/types.ts`). CI = typecheck + tests + contract test + web build.
- Core: `/decide` (rules + LLM, stricter only; Future You), HBAR payment / SaucerSwap savings / friend approval via ENS / cooling-off (Hedera schedule), HCS commitment + `/verify`, ENS names and rules on Sepolia, Uniswap mainnet signal + Sepolia swap, Proof panel, judge mode (demo account), MCP, Telegram friend approval.

## Feature flags (Railway env, default off, all on live; `GET /features`)
| Flag | What | Code |
|---|---|---|
| FEATURE_EXTENSION | Chrome extension at checkout | `extension/`, `web/public/checkout-demo.html` |
| FEATURE_VOICE | spoken verdict, mic on Shop | `web/components/Voice.tsx`, `shared/ask.ts` |
| FEATURE_SCREENSHOT | `POST /cart`, vision reads a cart | `server/agents/cart.ts` |
| FEATURE_TELEGRAM_CHAT | "should I buy X for ₹Y?" to @SecondThought_bot | `server/telegram/chat.ts`, `live-chat.ts` |
| FEATURE_WRAPPED | /wrapped share card PNG | `web/app/wrapped/`, `shared/wrapped.ts` |
| FEATURE_SCORE | score + streak in ENS text records, Friend page | `shared/score.ts`, `server/src/score.ts` |

Not built: Hedera lending yield (`docs/WIN-PLAN.md`), x402, ERC-8004, on-chain spend cap.

## Open (humans)
- See "Open risks" in `docs/OVERNIGHT-REPORT.md`: try the bot and voice on a real phone.
- Tell the team about contract v12 to v14.
- Record the video, submit the Uniswap feedback form, submit on ETHGlobal.

## Key facts for all AIs
- `amount` is always INR. Server converts with `HBAR_INR_RATE` (live 1000). Max 20 HBAR per payment, 0.005 ETH per swap.
- One Sepolia send queue per key (`server/ens/client.ts`).
- The Telegram bot polls on Railway: keep TELEGRAM_BOT_TOKEN empty on a local server. `scripts/telegram-ask.ts` sends without polling.
- Live checks: `node scripts/{mobile-flow,mobile-shots,extension-shots,voice-shots,cart-shots,wrapped-shots,score-shots}.mjs` (most send testnet transactions).
- `pnpm ens:refresh <user>` after a prompt or rules change, only for role=user names. `pnpm web:build` breaks a running `web:dev`.
- Commits: `type(area): message`, last line `AI-Assisted: ...`, no Co-Authored-By. Never commit .env.
