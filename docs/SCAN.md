# SCAN: Sat 5 Dec 2026 (Shantanu's laptop)

## Checks

| Check | Result |
|---|---|
| `pnpm typecheck` | PASS |
| `pnpm test` | PASS (41 tests, 4 files) |
| `pnpm test:contract` | PASS mock · real server SKIPPED (no `.env` on this laptop) |
| `pnpm web:build` | PASS (largest route `/friend`, 263 kB first load) |
| `pnpm server:dev` | FAIL to start: no `.env` here (`Missing or invalid HBAR_INR_RATE`). Need Dhruva's `.env` |
| `pnpm web:dev` | PASS (ready in ~3 s) |

**How the UX pass was done:** the real server could not start, so pages were clicked against the mock API on port 8788 (`MOCK_PORT=8788 pnpm mock`), plus once with no API at all to see the error states. ENS reads (profile, friend name) are live from Sepolia. **Not covered:** real LLM and chain latency, real tx links, and the MetaMask friend pass. Mock wording like "400% of what is left" and `MOCK` tx chips is mock-only, not a bug.

Screenshots: `docs/scan-shots/` (`desktop-*` = 1440×900, `phone-*` = 390×844; `*-fold.png` = what you see without scrolling). No console errors on any page.

## Findings (UX first)

| # | Severity | Page / file | Problem | Proposed fix |
|---|---|---|---|---|
| 1 | High | Shop, Trade (`app/shop/page.tsx`, `app/trade/page.tsx`) | The result and the "agents are discussing…" card render **below the product grid**. On a phone (and at 900 px desktop for Shop) you press Buy and **nothing visibly happens**. Only the button turns to "…". See `phone-04-shop-laptop-fold.png`. | `scrollIntoView({behavior:"smooth"})` on the Thinking card when busy starts and on the result when it arrives. Or open the result in a bottom sheet / modal on phone. |
| 2 | High | Shop, Trade (`lib/api.ts`) | No timeout on `fetch`. The real `/decide` calls the LLM and then a Hedera tx. If either hangs, the spinner runs forever and every Buy button stays disabled. | `AbortSignal.timeout(45_000)` in `call()`, with a clear "Took too long. Nothing was charged. Try again." message. |
| 3 | High | Friend (`app/friend/page.tsx`) | A judge is not the friend and has no friend wallet. They see Approve / Refuse **greyed out with no reason**, plus "Waiting for you (4)". The best demo moment (section 4, "What a friend can NOT do") is **hidden until something is already answered**, so a judge never sees it. | Say why the buttons are disabled ("Connect the friend's wallet (shan.secondthought.eth) to answer"). Always show section 4, plus a 20-second video/GIF or "watch the demo" link of the full approve/refuse flow. |
| 4 | High | Shop (`app/shop/page.tsx`) | User can't predict outcomes: shop shows no budget left, per-purchase limit (₹1,000), or goal progress. The "why" of ALLOW vs BLOCK vs APPROVAL only comes after clicking. | Small strip above the grid: "Limit ₹1,000 per buy · ₹X left this month · Goa trip ₹Y / ₹30,000". Data already exists in ENS records (`ProfileCard`) and `/stats`. |
| 5 | High | Setup (`app/page.tsx`) | The fast path for a judge is "Use demo account", but it is the secondary, grey button under a form that takes ~15 s and writes on Sepolia. After choosing it nothing changes near the button: the profile appears far below and "Go to the shop →" is at the very bottom (y≈1400 on desktop). Returning users land on the long hero every time. | Make the demo account the primary button ("Try it now, no sign-up"). After an account is chosen, swap the form for a compact "You are dhruva… · Go to the shop →" card at the top. |
| 6 | Medium | Setup | Placeholder `alice` looks like a typed value, but "Create my agents" stays disabled. It reads as a broken button. | Placeholder "your-name" in a lighter colour, or prefill and enable. Show the rule under the field (3–20 chars, a-z 0-9 -). |
| 7 | Medium | History (`app/history/page.tsx`) | Shows "No decisions yet. Try the shop." **while still loading** (items start as `[]`). On the real server this flashes a wrong empty state. | Add a `loading` flag; show a skeleton until the first load ends. |
| 8 | Medium | History | Each decision is a tall card (~250 px on phone) with debate, chips, Verify and date. With 10 decisions the page is 3,600 px tall (`phone-08-history.png`). Pending approvals don't update here (static `d.approval`, no polling). | Compact row (item · amount · badge · date), tap to expand. Reuse `useApproval` for pending rows. |
| 9 | Medium | Setup / profile (`components/ProfileCard.tsx`) | Spend and Save agents show the **same promptHash**. By design it is `sha256(spend.md + save.md)`, but a judge reads it as a copy-paste bug. Rows like `role: user` and raw `rulesHash` are jargon. | Label it "promptHash (both prompts)" with a tooltip, or hash each prompt. Hide `role`, add one line explaining rulesHash ("anyone can recompute this from the rules above"). |
| 10 | Medium | Shop, Trade, Friend, History (`lib/api.ts`) | Error text is a dev message: "Cannot reach the server at http://localhost:8788. Is it running?" On a hosted site that leaks a URL and tells a judge nothing. No Retry button. Friend page shows this error **and** "Nothing is waiting" at the same time. | Friendly text ("Our server is waking up. Retry") + Retry button. Hide empty states when there is an error. |
| 11 | Medium | Decision card (`components/DecisionView.tsx`) | NEEDS_APPROVAL result has no next step. User doesn't know the friend must open `/friend`. | Add "Send to Shan" / copy-link button and a "Open the friend view →" link. |
| 12 | Medium | Shop, Trade | Each new Buy wipes the previous result; no "see all in History" link. | Show a "See it in History →" link under the result. |
| 13 | Low | Trade (`app/trade/page.tsx`) | Demo-mode checkbox is long and loud (amber box). Market error nests the server message in brackets. "Sell: ETH" is a disabled select that looks like a broken control. | Short toggle "Simulate a +25% price spike". Show Sell ETH as plain text. |
| 14 | Low | History | Dates use US format `12/5/2026, 2:02:42 PM` in an INR app. Public log shows raw ISO timestamps. | `toLocaleString("en-IN", {dateStyle:"medium", timeStyle:"short"})` everywhere. |
| 15 | Low | Nav (`components/Nav.tsx`) | The account pill is how you change account, but it only says the name (tooltip on hover, nothing on phone). | Add a small "change" label or ✎ icon. |
| 16 | Low | Shop | Spend agent bubble is red (reads as "error"). Debate appears all at once, so the "two agents argue" story has no moment. | Use a neutral/violet for Spend. Reveal Spend → Save → verdict with ~400 ms stagger. |
| 17 | Low | Friend | Typing in "Whose purchases?" fires a full reload (history + every approval + ENS) **per keystroke** (`useEffect` on `user`). | Load on Reload/Enter or debounce 500 ms. |
| 18 | Low | All | Next.js dev "N" badge overlaps content on phone (dev only). | Ignore; gone in prod build. |

## Non-UX

| # | Severity | Area | Problem | Proposed fix |
|---|---|---|---|---|
| 19 | High | Setup / ops | Real server needs the shared `.env`; without it the contract test skips the real server and nothing real can be tested here. Hosting (M9) is still missing, so judges get nothing live. | Get `.env` from Dhruva privately; host server + web today (HANDOFF §0). |
| 20 | Medium | `server/mock/index.ts` | Mock returns a PAYMENT tx for NEEDS_APPROVAL, while the real server moves no money then. Mock and real disagree. | Return `txs: []` for NEEDS_APPROVAL in the mock. |
| 21 | Low | `docs/CONTEXT.md` | Still dated Fri 4 Dec; HANDOFF is newer. | Rewrite after today's plan. |

Not done in this scan (per instructions): `pnpm demo`, `web:e2e`, `ens:*`, `hedera:topup`, `uniswap:check`, MetaMask friend pass.
