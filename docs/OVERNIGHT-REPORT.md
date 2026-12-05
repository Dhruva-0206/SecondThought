# Overnight report (Sun 6 Dec, freeze night)

## Done (branch shantanu/sell-judge)
- **Demo fixed:** the demo account's weekly and monthly counts start clean for every visitor. Friend answers no longer time out (client waits 90 s). The score write on the demo account waits 60 s, so it no longer holds up the tour's swap.
- **Landing** tells the 1 AM story; **/judge** is the 5-step tour with proof links and prize cards.
- **Bug found and fixed:** every "on ENS" link opened the ENS manager app, which says our name "doesn't exist". They now open `/ens`, which reads the records live.
- README top, GIF, submission text, logo, cover, 4 screenshots, video script, judge Q&A.

## Live checks (production, 390 px)
| Flow | Result |
|---|---|
| Tour, fresh browser, 3 runs in a row | 3 of 3 pass; 56, 75, 57 s. Passed again after the last deploy (67 s) |
| Trade, shop, laptop approval, proof hash | pass |
| Extension on the demo checkout: blocked, allowed, approval | pass |
| Voice (fake microphone), cart screenshot, Wrapped, score on ENS | pass |
| Telegram message and tap, extension on a real shop with the live API, AirPods | NOT TESTED (need a human) |

98 unit tests, contract test, typecheck and web build pass. No rollback needed.

## Changed on the hosts
- Railway: `HBAR_INR_RATE` 100 → 1000, `DECIDE_PER_IP_PER_HOUR` 60 (was default 20; judges share venue Wi-Fi), `DECIDE_PER_DAY` 1000 (was 300).
- Moved 15 testnet HBAR from the operator to the Save agent (it pays the HCS fees).
- Rollback points from before tonight: Railway deployment `31a1c1b9`, Vercel `secondthought-5uev7rtrt`.

## Open risks
- **The headline number is ₹66,000, not ₹74,000:** that is what the Future You math gives for the demo persona (age 21). ₹74,000 would need age 20.
- **"60 seconds" is tight:** a tour takes 55 to 80 s, mostly Sepolia blocks. Steps can be tapped without waiting for the previous one.
- **Real-market trade:** blocked only while ETH volatility is above 50% (about 220% tonight). If the market calms, step 5 shows "Allowed" for both.
- **Funds:** about 600 testnet HBAR, estimated at 200+ tours. Top up from the Hedera faucet if traffic is heavy.
- Every tour's laptop step sends the friend a Telegram message. Mute the chat during judging if that bothers you.
- Your `pnpm web:dev` on port 3000 (running since 5 Dec) had its build folder overwritten once tonight: restart it.
- A stash on this machine holds an old index and 4 re-rendered screenshots from `shantanu/wow-voice` (`git stash list`).

## Left for you
1. Record the video (`docs/VIDEO-SCRIPT.md`); rehearse the Amazon shot and the Telegram tap.
2. Submit the Uniswap feedback form, then the ETHGlobal form (`docs/SUBMISSION.md`).
