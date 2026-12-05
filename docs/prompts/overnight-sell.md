# Planning prompt: freeze night (6 Dec 2026), given to Claude Code, unattended

Feature freeze: no new features, only clarity, polish and fixes. A judge sees 100+ projects: in 5 seconds they must
understand us, after a minute they must not forget us. One line everywhere: "Every agent protects you from your agent.
SecondThought protects you from yourself."

1. Fix the demo first: every judge visit behaves fresh (coffee allowed, ₹800 late-night order blocked and saved, big
   buy asks a friend). Test 3 times in a row in a fresh browser.
2. Landing page as a 5-second story: a 1 AM ₹800 order gets stopped, then what ₹800 is at 60 (real Future You math),
   the line, one button, live stats.
3. /judge: a guided 60-second tour, 5 steps, one tap each, with proof links and the prize each step serves.
4. One prize card each for Hedera, ENS, Uniswap on /judge and in the README.
5. README top 20 lines: logo, line, links, problem, GIF of the blocked purchase (390 px), what is real on-chain, one
   measured number.
6. Rewrite docs/SUBMISSION.md, remake logo and cover for thumbnail size, pick 4 screenshots.
7. Rewrite docs/VIDEO-SCRIPT.md: max 3 minutes, exact words, no code or terminal.
8. docs/JUDGE-QA.md: the 15 hardest questions with 2-line answers.
9. Final live test at 390 px, PR, merge on green CI, short overnight report.

Rules: branch shantanu/sell-*, small commits, AI-Assisted trailer only, deploy only after typecheck, tests and a live
test; roll back if anything breaks.
