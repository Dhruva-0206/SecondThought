Planning record, superseded. For what was actually built, see README.md and docs/CONTEXT.md. x402, ERC-8004, yield and an on-chain spend cap were planned here but are not built.

# SecondThought: Full Team Plan (v4)

**Event:** ETHGlobal Agentic Markets (async)
**Team:** Shantanu, Dhruva, Tanishqa
**Deadline:** Sun 6 Dec, 10:30 PM IST (we submit by 6 PM IST)
**Status:** FINAL DRAFT. Read it fully, agree, then start.

> **New in v4:** Section 9 explains how our 3 AIs (Shantanu's Claude, Dhruva's Claude Code, Tanishqa's Codex) share the work and talk to each other. Read it carefully, because it decides how fast we build.

---

## 0. Summary in 30 seconds

- **Idea:** AI agents that protect you **from your own impulse spending and impulse trading**, and put the money you did not waste to work.
- **Main message:** "Every AI agent project protects you from your agent. **SecondThought protects you from yourself.**"
- **Prizes:** Finalist + **Hedera Smartest DeFi Agent** + **ENS** + **Uniswap**.
- **Chains:** Hedera testnet (savings, DeFi, log) and Sepolia (ENS, Uniswap).
- **Roles:**
  - Shantanu + Claude = **integrator**: contract, agent brain, Uniswap, reviews, docs, video.
  - Dhruva + Claude Code = **Hedera + server**.
  - Tanishqa + Codex = **ENS + web app**, plus many small parallel tasks.
- **How the AIs talk:** through **GitHub** (issues = tasks, PRs = handoffs, CI = automatic checks), one shared `AGENTS.md`, and a frozen shared contract.

---

## 1. The problem

- People spend on impulse (food delivery, shopping, coffee) and then do not save.
- People also **trade on impulse**: they buy a token after its price has jumped, and then they lose money.
- Budget apps show charts **after** the money is gone. They do not act at the moment you decide.
- The person who breaks your rules is **you**, so the rules must be ones you cannot quickly bypass.

## 2. The solution

The user has two AI agents with different goals:

| Agent | Goal | What it does |
|---|---|---|
| **Spend agent** | Let the user enjoy life | Argues for the purchase or trade |
| **Save agent** | Help the user reach goals | Argues against waste, invests saved money, buys its own market data |

For each **purchase** or **trade**, the agents read the user's rules and live data. Then they give one decision with a short reason:

| Decision | When | What happens |
|---|---|---|
| `ALLOW` | Small, within budget, not impulsive | The purchase or swap goes through |
| `BLOCK_AND_SAVE` | Impulsive | Blocked. The amount moves into the savings goal on Hedera with a real DeFi action |
| `NEEDS_APPROVAL` | Above the user's limit | The **accountability friend** approves or refuses |

### Two places where SecondThought acts
1. **Spending guard:** purchases in a shop (simulated shop, real money movement).
2. **FOMO trade guard:** token swaps through **Uniswap**. Example: "This token rose 30% in 2 hours. You are chasing the price."

### Why we are different (say this everywhere)
Many past projects built spending limits **for agents** (Air Agents, Ognef, PIXPORT, Yareon, Agent Paymaster, SafeAgentVault, Bound). We do the opposite:
1. **Guardrails on the human, not on the agent.**
2. **Saved money is put to work** with a real DeFi action, not only a "no".
3. **Two agents with different goals** negotiate in front of the user.
4. **A friend holds one narrow key** to your discipline, on-chain.
5. **Private by design:** the public log has proofs, not your shopping list.

---

## 3. Prizes we target

Maximum 3 partner prizes. The Finalist prize is separate.

| Prize | Money | Our feature |
|---|---|---|
| **Finalist (top 10)** | 1,000 USDC per person + 500 USDC travel per person | The whole project |
| **Hedera: Smartest DeFi Agent** | $4k / $2k / $1k | Save agent decides and does a DeFi action on Hedera |
| **ENS: AI Agents with ENSv2** | $2k / $1.5k / $1k / $500 | Agent names, verified rules, friend role |
| **Uniswap: Build with Uniswap** | $1.5k / $1k / $500 | FOMO trade guard: allowed swaps run through Uniswap |

### 3.1 Hedera: Smartest DeFi Agent
- **Must:** an AI agent that **decides on and does** at least one DeFi action on Hedera testnet. README with setup, architecture and **how the agent decides**. Video of 5 minutes or less.
- **Extra points we aim for:** live data, guardrails + human approval, HCS audit trail, multiple agents, x402 data payment (nice-to-have), ERC-8004 / HCS-14 identity (only if time).

### 3.2 ENS: Best Integration of AI Agents with ENSv2
- **Must:** names on **Sepolia** that **really resolve**, **no hard-coded values**, ENS clearly improves identity or discovery, **a live demo link** (a video alone does not qualify).
- **Our use:** `<user>.secondthought.eth` with `spend.` and `save.` subnames. Text records: role, goal, **rules hash, prompt hash, model, version**. Address records point to the **Hedera accounts**. **Enhanced Access Control:** the friend can edit **only** the approval record, and a script tests this.

### 3.3 Uniswap: Build with Uniswap
- **Must:** a real Uniswap integration. The README points to the **exact files and lines**. `FEEDBACK.md` at the repo root. The **Uniswap Developer Feedback Form** (https://developers.uniswap.org/hackathon-feedback) with the link to `FEEDBACK.md`.
- **Our use:** allowed swaps go through Uniswap. Uniswap pool data is one input to the decision. (Stretch only: a v4 hook that rejects a swap when the ENS approval record says "no".)

---

## 4. Lessons from past winners

| Project | What it did well | What we take |
|---|---|---|
| **Bramble** (Mumbai finalist, ENS 1st) | Narrow roles with Enhanced Access Control, hashed commitments on HCS, a role test script, an honest write-up | Friend role, hashed HCS log, role test, README style |
| **AgentArena** (ENS winner) | Prompt hash, model and version in ENS records | Rules hash and prompt hash in our records |
| **Rebalanced** (Lisbon) | Hedera DeFi agent that pays x402 for live data | Save agent pays for its price data |
| **Tap2ETH, RupeeRail** (Mumbai finalists) | A real payment moment; India's UPI | UPI QR scan as input (nice-to-have) |
| **Aven** (Mumbai finalist) | One sharp problem, deep solution, mainnet | One sharp problem; tiny mainnet run if time |
| **cashmeifyoucan** (NY, Hedera winner) | "AI agents fight over your invoice" | "Your Spend and Save agents fight over your coffee" |
| **Air Agents** (Mumbai finalist) | Auto-pay under a limit, approval above it | **We do not copy** its interface or make limits our main idea |

---

## 5. Scope

### 5.1 MUST have (by Saturday night)
| # | Feature | Human + AI |
|---|---|---|
| M1 | Web app: user sets salary, budget, savings goal, friend | Tanishqa + Codex |
| M2 | Shop page; a purchase starts a decision | Tanishqa + Codex |
| M3 | Spend + Save agents decide, with a short debate as the reason | Shantanu + Claude |
| M4 | Hedera testnet: accounts, savings goal, **one real DeFi action** on `BLOCK_AND_SAVE` | Dhruva + Claude Code |
| M5 | HCS topic with a hashed commitment per decision | Dhruva + Claude Code |
| M6 | ENS on Sepolia: name, 2 subnames, records read live, rules hash check | Tanishqa + Codex |
| M7 | Friend approval through an ENS record only the friend can edit + role test | Tanishqa + Codex |
| M8 | **FOMO trade guard**: Trade page + decision + Uniswap swap | Shantanu + Claude (logic, Uniswap), Tanishqa + Codex (page) |
| M9 | Deployed live link | Tanishqa + Codex |
| M10 | README, AI_USAGE.md, FEEDBACK.md, demo video | Shantanu + Claude |

### 5.2 NICE to have (in this order, only after all MUST items work)
1. Save agent pays for price data through **x402** (Dhruva).
2. Cool-off timer for impulse purchases (Shantanu + Tanishqa).
3. **UPI QR scan** as the purchase input (Tanishqa).
4. Voice: the two agents speak with different voices (Tanishqa).
5. Smart salary investing, sized by price and volatility (Shantanu + Dhruva).
6. Uniswap v4 hook (Shantanu + Dhruva). Hard: only if everything else is done.
7. Tiny Hedera mainnet run (Dhruva).

### 5.3 NOT doing
AirPods or head control, a UPI payment bridge, real shop payments, date planning, real outside revenue.

---

## 6. Architecture

```
                 [Web app: Next.js, deployed on Vercel]
                  Setup | Shop | Trade | Friend | History
                                 |
                                 v
                 [Agent server: Node / TypeScript]
                  - Spend agent + Save agent (LLM)
                  - Decision engine (rules + live data)
                  - Hedera SDK / Agent Kit
                  - Uniswap calls
                  - ENS reads (viem)
                 /                               \
                v                                 v
   [Hedera testnet]                       [Sepolia]
   - Agent Accounts / accounts            - ENS: <user>.secondthought.eth
   - Savings goal                           spend. / save. subnames
   - DeFi action                            records: role, rules hash,
   - HCS topic: hashed decision log           prompt hash, Hedera address
   - x402 data payment (nice-to-have)       friend role: approval record only
                                          - Uniswap swaps for allowed trades
```

### 6.1 Purchase flow
1. User clicks **Buy** (or scans a UPI QR, nice-to-have).
2. Server reads the rules from ENS and checks the **rules hash**.
3. Agents decide: `ALLOW`, `BLOCK_AND_SAVE` or `NEEDS_APPROVAL`, with a reason.
4. `ALLOW` → payment on Hedera. `BLOCK_AND_SAVE` → DeFi action into savings. `NEEDS_APPROVAL` → the friend writes approve/refuse to their ENS record.
5. Hashed commitment to HCS.

### 6.2 Trade flow
1. User picks a token and amount on the **Trade** page.
2. Server gets live data: price change, volatility, the user's trades this week.
3. Agents decide with a reason.
4. `ALLOW` → **Uniswap** swap. `BLOCK_AND_SAVE` → amount into savings on Hedera. `NEEDS_APPROVAL` → the friend decides.
5. Hashed commitment to HCS.

### 6.3 Decision engine
- A **rule layer** sets the hard limits (predictable and testable).
- The **LLM** writes the debate and the reason, and can only make a decision **stricter**, never looser.
- Inputs: budget left, goal progress, upcoming bills, amount, price change, volatility, recent purchases and trades, limits from ENS.

### 6.4 Checks to do first (Friday evening, before coding)
| Check | Who |
|---|---|
| Hedera **Agent Accounts** on testnet? How to create one? | Dhruva + Claude Code |
| Which **Scaffold-HBAR** template helps? | Dhruva + Claude Code |
| Which **DeFi protocol works on Hedera testnet**? | Dhruva + Claude Code |
| How does **ENSv2 Enhanced Access Control** work on Sepolia? | Tanishqa + Codex |
| Which testnets does the **Uniswap API** support? | Shantanu + Claude |

Each answer goes into `docs/DECISIONS.md` within 1 hour.

---

## 7. Shared contract

`shared/types.ts` is the contract (now v2). Change it only through a PR labeled `contract-change` and a message to the team. The code file is the source of truth; this section is the summary.

- `DecisionRequest.amount` is **always INR**. The server converts to HBAR with `HBAR_INR_RATE` (from `.env`, live price later).
- `AgentDecision` has `txs: TxRef[]` (`chain`, `kind` = PAYMENT | SAVINGS | DEFI | SWAP | HCS, `txId`, `url`) and `amountHbar?`. It no longer has `txLinks`.
- `UserStats` has `savedTotalInr`, `savedTotalHbar` and the decision counts.
- `DecisionContext` (`budgetLeftInr`, `goalProgressInr`, `recentDecisions`, `priceChangePct?`, `volatility?`) is what the server passes to the agent module.
- `AgentEngine.decide(req, rules, ctx)` is the agent module interface. It returns `decision`, `spendAgentSays`, `saveAgentSays`, `finalReason`. The server then does the money moves.
- `HcsCommitment` `{ v: 1, requestId, commitment, timestamp }` is the HCS message. `commitment = sha256(requestId|decision|amountInr|rulesHash|promptHash|timestamp|salt)`. The salt stays server-side. Item and merchant never go on-chain.
- Friend approval is an ENS text record on the user's name: key `secondthought.approval.<requestId>`, value `APPROVED` or `REFUSED`. No record means `PENDING`. The server only reads it.

Endpoints:
- `POST /decide` → `AgentDecision`
- `GET /approval/:requestId` → `{ state: ApprovalState }` (reads the ENS record; no write endpoint)
- `GET /history/:ensName` → `AgentDecision[]`
- `GET /stats/:ensName` → `UserStats`

---

## 8. Roles (humans)

| Person | Role | Owns folders |
|---|---|---|
| **Shantanu** | Integrator and product lead. Final say on the contract and on merges to `main` | `/shared`, `/server/agents`, `/server/uniswap`, `/docs` |
| **Dhruva** | Hedera and server lead | `/server` (except agents, uniswap), `/contracts` |
| **Tanishqa** | ENS and frontend lead | `/web`, `/ens` |

Each human is responsible for their AI's output. **Each of us must understand the code our AI writes** (ETHGlobal rule, and judges will ask).

---

## 9. How our 3 AIs work together (the important part)

### 9.1 The idea
Last time, the AIs talked through one long `parallel.md` file. That has 3 problems:
1. It grows long, so the AIs read old and wrong context.
2. Two people edit it at the same time, so it conflicts.
3. Nothing checks that what one AI says is true.

This time the AIs talk through **GitHub** and **files that machines check**:

| Need | Old way | New way |
|---|---|---|
| "What should I do?" | Read parallel.md | **GitHub Issue** with a fixed template |
| "What did the others do?" | Read parallel.md | **PR description** + `scripts/status.sh` |
| "What are the shapes of the data?" | Text in parallel.md | **`shared/types.ts`** (the compiler checks it) |
| "Does my part still work with theirs?" | Hope | **CI** runs typecheck + contract tests on each PR |
| "What did we decide?" | Lost in history | **`docs/DECISIONS.md`** (short, one line per decision) |
| "Where are we now?" | Long file | **`docs/CONTEXT.md`**, max 60 lines, **rewritten, not appended** |

### 9.2 Each AI's strengths, and how we use them

| AI | Best at | Its main jobs |
|---|---|---|
| **Shantanu's Claude** | Long reasoning, planning, writing, reviewing big diffs, finance logic | **Integrator.** Writes the contract and the issues. Agent prompts and decision engine. Uniswap module. Reviews Codex PRs. README, AI_USAGE, FEEDBACK, video script |
| **Dhruva's Claude Code** | Deep multi-step coding, debugging SDKs, running and fixing until it works | **Hard backend.** Hedera accounts, DeFi action, HCS, x402, server endpoints. One large task at a time |
| **Tanishqa's Codex** | Many small, well-defined tasks; **Codex cloud runs several tasks in parallel** and opens PRs; GitHub code review with `@codex review` | **Breadth.** Web pages, ENS scripts, role test, unit tests, small fixes. Runs 2–4 tasks at once. **Reviews all Claude PRs** |

Two key rules:
1. **Cross-review:** code written by Claude is reviewed by Codex, and code written by Codex is reviewed by Claude. Different models find different bugs.
2. **Big tasks to Claude Code, many small tasks to Codex.** Do not give Codex a vague large task. Do not waste Claude Code on small UI changes.

### 9.3 Usage limits (plan for them)
- **Claude Pro has usage limits** that reset every few hours. Dhruva and Shantanu must not waste it:
  - Start each task in **plan mode**, agree on the plan, then build.
  - Give the AI the **issue number and the exact files**, not "read the whole repo".
  - Use `/clear` between unrelated tasks, so old context does not use the limit.
  - When the limit is near, switch to work that does not need the AI: testing, reading docs, recording.
- **Codex:** use cloud tasks for parallel work. Keep each task small, so one failure does not cost much.
- If one person's AI hits its limit, **another AI takes the next issue**. Issues make this easy, because each issue contains all its context.

### 9.4 Repo files that make the AIs talk

```
AGENTS.md              ← rules for ALL AIs (Codex reads it automatically)
CLAUDE.md              ← one line: @AGENTS.md (Claude Code reads the same rules)
.claude/commands/
  start.md             ← /start : the session-start routine
  finish.md            ← /finish : the session-end routine
.github/
  ISSUE_TEMPLATE/task.md
  pull_request_template.md
  workflows/ci.yml     ← typecheck + tests on every PR
shared/types.ts        ← the frozen contract
server/mock/           ← mock server that returns contract-shaped data
scripts/status.sh      ← prints open issues and PRs by owner
docs/
  CONTEXT.md           ← current state, max 60 lines, rewritten
  DECISIONS.md         ← one line per decision
  prompts/             ← agent prompts + important AI prompts (ETHGlobal needs these)
```

#### `AGENTS.md` (content)
- One paragraph: what SecondThought is. Link to `docs/SPEC.md`.
- Folder ownership table. **Never edit a folder you do not own.** If you need a change there, open an issue for its owner.
- **Never change `shared/`.** If you need a contract change, open an issue with the label `contract-change`. Only Shantanu changes `shared/`.
- **Session start:** `git pull` → read `docs/CONTEXT.md` → run `scripts/status.sh` → read your issue with `gh issue view <n>`.
- **Session end:** run typecheck and tests → commit in small steps → open or update the PR with the template → comment on the issue → if the project state changed, rewrite `docs/CONTEXT.md`.
- Commit message format: `type(area): message` + a trailer line `AI-Assisted: claude-code | claude | codex | none`.
- No secrets in the repo. Use `.env` and `.env.example`.
- Stack: TypeScript everywhere, pnpm, Next.js, viem, Hedera SDK.

#### Issue template (`task.md`)
Every task is one issue. An AI must be able to do it **from the issue alone**.
```
Goal: <one sentence>
Owner: <human> + <AI>
Files you may change: <paths>
Contract used: <types from shared/types.ts>
Done when:
- [ ] <test or visible result>
- [ ] typecheck + tests pass
Depends on: #<n> (or none)
Notes / links: <docs>
```

#### PR template = the handoff
```
Closes #<n>
What I did: <3 lines>
How to test: <commands>
What other AIs must know: <new env vars, new endpoints, changed behaviour>
What is not done / known issues:
AI-Assisted: <tool>
```
The section **"What other AIs must know"** is the message from one AI to the others. Each AI reads recent merged PRs at session start (through `scripts/status.sh`).

#### `scripts/status.sh`
Uses `gh` to print: open issues by owner, open PRs, last 5 merged PRs with their "What other AIs must know" text. This is always current, because GitHub is the single source of truth. No status file goes old.

#### Slash commands for the two Claudes
- `/start`: do the session-start routine from AGENTS.md, then summarise the issue and propose a plan.
- `/finish`: do the session-end routine from AGENTS.md.
- Tanishqa gives Codex the same instruction in one line: "Follow the session start routine in AGENTS.md, then do issue #<n>."

### 9.5 Mock-first so nobody waits
- In the first hour, Shantanu's Claude makes `server/mock/`. It returns fake `AgentDecision` objects in the exact contract shape.
- Tanishqa's Codex builds all pages against the mock at once.
- Dhruva's Claude Code builds the real Hedera server in parallel.
- A **contract test** in CI calls both the mock and the real server and checks that the shapes match. When the real server passes, the web app switches with one env variable: `NEXT_PUBLIC_API_URL`.

### 9.6 The work loop

```
Shantanu's Claude writes issues from SPEC  ─┐
                                            v
     ┌───────────── GitHub Issues (one task each) ─────────────┐
     v                          v                              v
Dhruva's Claude Code      Tanishqa's Codex               Shantanu's Claude
(1 big task at a time)    (2–4 small tasks in parallel)  (agents, Uniswap)
     │                          │                              │
     └──────────── PR with handoff template ───────────────────┘
                                v
                   CI: typecheck + tests + contract test
                                v
             Cross-review: Codex reviews Claude PRs,
                           Claude reviews Codex PRs
                                v
                  Shantanu merges to main (3+ times a day)
                                v
        Shantanu's Claude rewrites docs/CONTEXT.md if the state changed
```

### 9.7 Short prompts we use (copy these)
Keep prompts short. The issue holds the detail.
- Claude Code / Claude: `/start` then `Do issue #12.`
- Codex: `Follow the session start routine in AGENTS.md, then do issue #12.`
- Review by Codex on GitHub: comment `@codex review` on the PR.
- Review by Claude: `Review PR #15 against issue #12 and shared/types.ts. List bugs only.`
- End: `/finish` (Claude) or `Follow the session end routine in AGENTS.md.` (Codex)

### 9.8 Initial issue backlog
Shantanu's Claude creates these issues with `gh` in the first hour.

| # | Task | Owner + AI | Depends on |
|---|---|---|---|
| 1 | Repo skeleton, AGENTS.md, CLAUDE.md, templates, CI, status.sh | Shantanu + Claude | — |
| 2 | `shared/types.ts` + mock server | Shantanu + Claude | 1 |
| 3 | Check: Hedera Agent Accounts, Scaffold-HBAR, testnet DeFi protocol | Dhruva + Claude Code | — |
| 4 | Check: ENSv2 Enhanced Access Control on Sepolia | Tanishqa + Codex | — |
| 5 | Check: Uniswap API testnets | Shantanu + Claude | — |
| 6 | Hedera accounts (user, Spend, Save) + first transfer | Dhruva + Claude Code | 3 |
| 7 | Savings goal + DeFi action on `BLOCK_AND_SAVE` | Dhruva + Claude Code | 6 |
| 8 | HCS topic + hashed commitments + reader | Dhruva + Claude Code | 6 |
| 9 | Real server endpoints passing the contract test | Dhruva + Claude Code | 2, 7, 8 |
| 10 | Web app shell + Setup page (mock) | Tanishqa + Codex | 2 |
| 11 | Shop page + decision view with debate (mock) | Tanishqa + Codex | 2 |
| 12 | Friend page: approve / refuse (mock) | Tanishqa + Codex | 2 |
| 13 | History + stats page (mock) | Tanishqa + Codex | 2 |
| 14 | ENS: name, subnames, records, rules hash | Tanishqa + Codex | 4 |
| 15 | ENS: friend role + role test script | Tanishqa + Codex | 14 |
| 16 | Decision engine: rule layer + tests | Shantanu + Claude | 2 |
| 17 | Spend / Save agent prompts + LLM module + prompt hash | Shantanu + Claude | 16 |
| 18 | FOMO data: price change, volatility, trade count | Shantanu + Claude | 5 |
| 19 | Uniswap swap for `ALLOW` trades | Shantanu + Claude | 5, 18 |
| 20 | Trade page (mock) | Tanishqa + Codex | 2 |
| 21 | Switch web app from mock to real server | Tanishqa + Codex | 9 |
| 22 | Deploy to Vercel | Tanishqa + Codex | 21 |
| 23 | README, AI_USAGE.md (built from commit trailers), FEEDBACK.md | Shantanu + Claude | — |
| 24 | x402 data payment (nice-to-have) | Dhruva + Claude Code | 9 |
| 25 | UPI QR scan (nice-to-have) | Tanishqa + Codex | 11 |

Codex can run issues 10, 11, 12, 13 and 20 **at the same time** as cloud tasks, because they all use the mock.

### 9.9 AI_USAGE.md from commit trailers
Each commit has `AI-Assisted: <tool>`. On Sunday, Shantanu's Claude runs `git log` and builds `AI_USAGE.md` automatically: which files each AI helped with. This saves time, and it is accurate, which ETHGlobal asks for.

### 9.10 What humans do (not the AI)
- Decide, and agree on the contract.
- Read and understand every PR before approving it.
- Test on a real browser and real testnet accounts.
- Talk to mentors at the Feedback Session.
- Record the video with real voices.
- **Use the app for real from Saturday morning** to get the measured results.

---

## 10. Timeline (IST)

| When | Shantanu + Claude | Dhruva + Claude Code | Tanishqa + Codex |
|---|---|---|---|
| **Fri 7–8 PM** | Issues #1, #2: skeleton, AGENTS.md, contract, mock. Create backlog | Issue #3: Hedera checks | Issue #4: ENS check |
| **Fri 8–10 PM** | #5 Uniswap check, #16 rule layer | #6 accounts + first transfer | #10–#13 pages on mock (parallel) |
| **Fri 10:30 PM** | **Feedback Session (all).** Show mock flow + 1 real Hedera tx. Ask Hedera, ENS, Uniswap mentors if the plan qualifies | | |
| **Fri night** | #17 agent prompts | #7 DeFi action | #14 ENS names + records |
| **Sat morning** | #18 FOMO data, review PRs | #8 HCS, #9 real endpoints | #15 friend role, #20 Trade page |
| **Sat afternoon** | #19 Uniswap swap | Fix integration bugs | #21 switch to real server, #22 deploy |
| **Sat evening** | All MUST done. **All 3 use the app for real.** Nice-to-haves only after. Stop new features at night | | |
| **Sun morning** | #23 docs, measured results | Bug fixes, #24 if time | Bug fixes, #25 if time |
| **Sun 1–4 PM** | Record + edit video | Help test | Help test |
| **Sun 6 PM** | **Submit** | | |
| **Mon 10:30 PM** | Live judging, if selected | | |

---

## 11. README structure (Bramble style)

1. The problem (3 lines)
2. What SecondThought does
3. How it works (purchase flow + trade flow)
4. How the agents decide (rule layer + LLM)
5. Partner technology: Hedera (HashScan links), ENS (names, role test), Uniswap (**exact files and lines**, tx links)
6. **Measured results** (example: "48 hours, 3 users, 41 decisions, ₹X saved, Y trades blocked, Z refused by a friend")
7. **Known limits** (simulated shop, testnet, software keys)
8. Setup
9. How we built it with 3 AIs (link to AI_USAGE.md and `docs/prompts/`)

---

## 12. Demo video script (about 3 min 30 s)

| Time | Show | Say |
|---|---|---|
| 0:00–0:15 | Title | "Every AI agent project protects you from your agent. We built one that protects you from yourself." |
| 0:15–0:35 | ENS name, 2 agents, "Rules verified" | "Each agent has an ENS name. Its rules are hashed on-chain, so nobody changes them in secret." |
| 0:35–0:55 | Coffee | Agents agree → allowed |
| 0:55–1:30 | Impulse purchase | Debate → blocked → money into the goal on Hedera (HashScan) |
| 1:30–2:05 | Token +30% | "Chasing the price" → blocked. Normal trade → allowed → Uniswap swap (tx) |
| 2:05–2:40 | Big purchase | Friend refuses from their own account; the friend **cannot** edit anything else |
| 2:40–3:10 | History + HCS | Proofs, not the shopping list. Weekend numbers |
| 3:10–3:30 | Close | "SecondThought. The agent that makes you think twice." |

Rules: 2–4 minutes, 720p+, laptop screen recording, real voices, **not sped up**, no AI voice, no music-only.

---

## 13. Submission checklist

**General:** public repo with many small commits from all 3 · README · AI_USAGE.md + `docs/prompts/` · live link works in a fresh browser · video meets the rules · Finalist judging selected

**Hedera:** real DeFi action on testnet (HashScan) · HCS log with demo entries · README explains how the agent decides

**ENS:** names on Sepolia resolve live · no hard-coded values · role test passes · live link in submission

**Uniswap:** swap tx link · README points to exact files and lines · `FEEDBACK.md` at root · Uniswap feedback form sent

---

## 14. Risks

| Risk | What we do |
|---|---|
| Agent Accounts not on testnet | Normal accounts + limits in server + simple contract |
| No DeFi protocol on Hedera testnet | Own simple vault contract or HTS token swap; ask mentors |
| ENSv2 access control hard on Sepolia | Ask ENS mentors early; fallback: friend writes a record they own |
| Uniswap API not on our testnet | Call Uniswap router contracts directly on Sepolia |
| A Claude hits its usage limit | Next issue goes to another AI; human does non-AI work |
| Merge conflicts | Folder ownership + frozen contract + small PRs |
| Running out of time | Cut nice-to-haves. Never cut M4, M6, M8, M9 |

---

## 15. "Why not just UPI?"

UPI moves money, but it cannot stop you from breaking your own rules, and a friend cannot share control of it. In SecondThought, the rules live on-chain and are verified, a friend holds a narrow approval key, and saved money is invested at once. We can still use the UPI QR code as the input.

---

## 16. Open questions for review

1. Name **SecondThought** OK?
2. Roles in sections 8 and 9.2 OK?
3. Savings goal: Agent Account or contract? (after check #3)
4. Hedera testnet DeFi action? (after check #3)
5. Uniswap testnet? (after check #5)
6. Commits: keep the `AI-Assisted:` trailer and no co-author lines, like PoP?
