# Overnight report (Sat 5 Dec)

## What I did
- Checked the Hedera, ENS and Uniswap prize pages against the repo: `docs/WIN-PLAN.md`.
- Built: Proof panel, live stats strip, judge-mode friend buttons (no wallet), ENS agent-card records.
- Wrote: README (judge guide, mermaid diagram, per-prize sections, measured results, limits), AI_USAGE, VIDEO-SCRIPT, SUBMISSION.
- `shared/types.ts` untouched.

## Deployed
- Railway API and Vercel web, both from branch `shantanu/overnight`, after typecheck, 58 tests, web build and local checks. No rollback needed.
- On-chain: 10 ENS text records on spend./save.dhruva (Sepolia).

## Live test (fresh tab, API timings from curl)
| Flow | Result |
|---|---|
| Coffee allow | ALLOW, HBAR payment, 4.7 s |
| Blocked purchase (Zomato) | BLOCK_AND_SAVE, SaucerSwap, 5.8 to 9.5 s |
| Trade, Demo mode | BLOCKED and saved, 7.5 s |
| Trade, allowed swap | NOT TESTED: my own test trades tripped volatility and trade-frequency rules |
| Friend approval, UI judge button | APPROVED, paid, Proof hash matches, 15.2 s |
| Friend approval, Telegram | NOT TESTED (needs a human tap; code unchanged) |
| Cooling-off (120 s) | EXECUTED 4 s after due time |
| History, Friend page | Not re-clicked; unchanged by this work |
| Phone width | Tab resized to 390 px, but the screenshots were rendered wide, so layout at phone width is not confirmed |

## Left for the humans
1. Record the 3-minute video from `docs/VIDEO-SCRIPT.md`.
2. Submit https://developers.uniswap.org/hackathon-feedback with the FEEDBACK.md link.
3. Paste `docs/SUBMISSION.md` into the ETHGlobal form (add repo and video links).
4. Tap one Telegram approval and one allowed trade (after the weekly rules reset or with a fresh account) before recording.
5. Note: judge mode lets anyone approve the demo account's requests. Remove `/demo/friend` if you do not want that.
