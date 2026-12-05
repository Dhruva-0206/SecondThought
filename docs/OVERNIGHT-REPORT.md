# Overnight report (Sat 5 to Sun 6 Dec)

Unattended run, from about 11 PM IST. PRs #55 to #61 plus the final docs PR, each merged on green CI and deployed (Railway + Vercel).

| # | Feature | State | Flag (live) | Live test on production | PR |
|---|---|---|---|---|---|
| 1 | Chrome extension at checkout + demo page | Done | `FEATURE_EXTENSION` on | Demo page at 390 px: blocked 7.0 s, allowed 4.9 s, friend approval. Amazon.in and Flipkart public product pages: intercepted and price read (locally, API stubbed) | #55 |
| 2 | Voice: spoken Future You, mic button | Done | `FEATURE_VOICE` on | Fake microphone: question to spoken answer 7.4 s | #56 |
| 3 | Cart screenshot | Done | `FEATURE_SCREENSHOT` on | Drawn cart: read ₹836 in 1.9 s, decision 7.4 s | #57 |
| 4 | Savings earn yield | **Skipped** | none | Bonzo testnet: one pool paused, the other never used (0% rate). See WIN-PLAN | #58 |
| 5 | Telegram chat agent | Done, one gap | `FEATURE_TELEGRAM_CHAT` on | Handler run locally with real testnet decision and real Bot API replies; hosted bot is polling. **No question typed by a person yet** | #59 |
| 6 | SecondThought Wrapped | Done | `FEATURE_WRAPPED` on | PNG downloaded at 390 px | #60 |
| 7 | Discipline score on ENS | Done | `FEATURE_SCORE` on | Purchase to new score on the Friend page in about 20 s | #61 |

Turn any feature off: Railway variable `FEATURE_<NAME>=0` (the API redeploys; web and extension follow).

## Test results
- `pnpm typecheck`, web typecheck and 97 unit tests pass; CI (also contract test and web build) green on every merged PR.
- Original flows re-run on production with all flags on (390 px): calm-market trade with real swap 17.6 s, blocked purchase 7.0 s, cooling-off start 2.4 s, laptop approval to paid 15.9 s, proof hash matches, History verify matches, no horizontal overflow. Friend approval with a real wallet or a Telegram tap was not tried.
- Contract is now v14 (feature flags, `CartReading`). Team has **not** been messaged: please tell Dhruva and Tanishqa.
- Fixed on the way: a count or model number ("2 pizzas", "iPhone 15") is no longer taken as a price; Wrapped does not count a purchase bought anyway; one retry for Telegram network errors.

## Open risks (read before recording)
1. **Coffee is blocked on the demo account** (repeat-category rule: 3 coffees a week). Use a new name from Setup, or the extension demo's notebook, for an "allowed" shot. I did not wipe history.
2. **Message @SecondThought_bot once yourself** ("should I buy pizza for ₹600?"). My tests also sent a few messages and approval requests to your Telegram.
3. Voice was not tried on a real phone or AirPods. iPhone needs one tap before it will speak; try it.
4. Anyone who finds the bot or installs the extension spends the shared testnet wallets (limits: 20/IP/hour, 300/day). Balances at midnight: operator 545 HBAR, server 2.48 Sepolia ETH, friend 0.05 ETH.
5. A trade or ENS action right after a decision can wait about 15 s for the score write. Trade and approve were slower in tonight's single run (17.6 s, 15.9 s vs 10.0 s, 6.9 s before); Sepolia block time alone can explain that, not measured further.
6. Railway sometimes logs `telegram: fetch failed` (seen before tonight too).
7. Amazon/Flipkart/Zomato checkout pages behind a login are untested with the extension.

## Still for humans
Record the video (`docs/VIDEO-SCRIPT.md`), submit the Uniswap feedback form, paste `docs/SUBMISSION.md` into ETHGlobal. Deadline: Sun 6 Dec, 6 PM IST.

Local leftovers: git worktree `Desktop/HACKATHON/st-deploy` (has a copy of `.env`; remove with `git worktree remove ../st-deploy --force`).
