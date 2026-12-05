# Overnight report (Sat 5 Dec, two passes)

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

## Pass 2 (branch shantanu/overnight-2)
- **Allowed trade:** real mainnet volatility is about 150% (limit 50%), so a normal trade is always blocked. Added judge-mode "Calm market" (contract v11, `DecisionRequest.demoCalm`), honored for the demo account only. Live: LINK and USDC trades ALLOW with real Sepolia swaps, e.g. https://sepolia.etherscan.io/tx/0x3cdcc2d5ae5708370ee418b066432366c8a43e5df125ffd9fd2a968b9cb04425
- **`/demo/friend`:** unknown request 404, any account but the demo account 403, closed request 400. Unit tests in `server/src/demo.test.ts`.
- **CI:** runs on pull requests and on pushes to main, green on the last 5 main runs. No change needed.
- **Phone:** Playwright mobile emulation (390 px, 3x, touch), all 5 pages plus the full flow: no horizontal overflow, no layout bug found. Screenshots: `docs/screenshots/mobile-*.png`. Scripts: `scripts/mobile-shots.mjs`, `scripts/mobile-flow.mjs`.
- **Finalists:** 10 showcase pages read, gaps in `docs/WIN-PLAN.md`. Built the read-only MCP endpoint `POST /mcp` and the `agent.mcp` ENS record (2 more Sepolia txs).
- **Live re-test (mobile emulation):** trade allowed 10.0 s, blocked purchase 5.4 s, cooling-off start 2.4 s, laptop approve to paid 6.9 s, proof hash matches. Timings in the README.
- **Still not tested by me:** Telegram tap. Not built: on-chain spend cap, x402, ERC-8004, World ID, Ledger.
- 65 tests pass.
