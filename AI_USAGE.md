# AI usage

ETHGlobal allows AI tools if we document where and how we used them. Every commit ends with an `AI-Assisted:` trailer. Counts from `git log --format='%(trailers:key=AI-Assisted,valueonly)'` on 5 Dec 2026:

- claude-code: 128 commits
- claude: 10 commits
- none: 1 commit

## Tools
| Person | Tool | Main use |
|---|---|---|
| Shantanu | Claude / Claude Code | Planning, shared contract, agent decision logic and prompts, Uniswap module, docs, reviews, the overnight pass (Proof panel, stats strip, judge-mode friend buttons, ENS agent-card records, README) |
| Dhruva | Claude Code | Hedera integration, server, ENS resolver, Telegram, cooling-off, deployment |
| Tanishqa | Codex / Claude Code | Web app, ENS web parts, tests, reviews (her commits carry the trailer of the tool she used) |

## How we directed the AI
- The full plan is in `docs/SPEC.md`; rules for every AI are in `AGENTS.md` (small commits, `type(area): message`, no secrets, contract changes by PR).
- Each task was a GitHub issue and each change a reviewed PR. Decisions are in `docs/DECISIONS.md`; planning prompts are in `docs/prompts/`.
- The LLM inside the product (Claude Haiku, `server/agents/`) can only make a decision stricter than the rule layer; its prompt is hashed and published on ENS.

## What we wrote and decided ourselves
- The idea, the two-agent design, the rule list and limits, which prizes to target, the friend-key trust model on ENS, the demo caps, and the cooling-off feature.
- We tested everything on the live testnets ourselves and fixed what the AI got wrong (for example Sepolia pool prices that are not market prices, see `FEEDBACK.md`).
