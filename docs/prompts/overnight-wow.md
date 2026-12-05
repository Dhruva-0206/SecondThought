# Planning prompt: unattended night build, 5 Dec 2026 (given to Claude Code, shortened)

Rules: one branch per feature (shantanu/wow-<name>), small commits ending "AI-Assisted: claude-code", no AI co-author lines. Each feature behind an env flag, default off, turned on live only after typecheck, tests and a live test. Never break shop, trade, friend approval, cooling-off or History. Max 90 minutes per feature; if stuck, say why and move on. No secrets in the repo; bump the contract version when shared/types.ts changes.

Build, in order of judge impact:
1. Chrome extension "SecondThought at checkout" for Amazon, Flipkart and Zomato, with a demo page.
2. Voice: speak the Future You line; a mic button "Should I buy this?".
3. Cart screenshot read by the vision model, then the normal decision.
4. Savings earn yield on Hedera testnet lending; if it does not work, document why and skip.
5. Telegram chat agent: "should I buy X for ₹Y?".
6. "SecondThought Wrapped" share card, downloadable as PNG.
7. Discipline score and streak on ENS text records, shown on the Friend page.

After each: live test at 390 px, screenshots, PR, merge on green CI, deploy. At the end: README, video script, submission text, overnight report, context.
