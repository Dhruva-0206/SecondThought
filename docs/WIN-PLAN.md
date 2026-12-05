# Win plan (Sat 5 Dec night)

Sources: the three prize pages on ethglobal.com/events/agenticmarkets/prizes (Hedera, ENS, Uniswap Foundation). The past-finalist showcase was not reviewed (time-boxed); the plan is built on the prize text only.

## Requirements check

### Hedera: Smartest DeFi Agent ($7,000)
| Requirement | Status |
|---|---|
| AI agent decides and executes one DeFi action on testnet | Met: SaucerSwap V2 swap HBAR to USDC on a blocked purchase |
| Public repo, README with setup, architecture, how it decides | README sections still to write (Step 4) |
| Demo video, 5 min max | Script in docs/VIDEO-SCRIPT.md, recording is human work |
| Extra: live data | Met: Uniswap mainnet pool data feeds the FOMO check |
| Extra: guardrails, human approval | Met: caps, friend approval, cooling-off |
| Extra: decision audit trail on HCS | Met: one commitment per decision, `/verify` |
| Extra: multiple agents | Met: Spend, Save, Future You |
| Extra: x402, ERC-8004 / HCS-14 identity | Not done. Agent identity is on ENS instead. |

### ENS: AI Agents with ENSv2 ($5,000)
| Requirement | Status |
|---|---|
| Names registered on Sepolia and resolve | Met: secondthought.eth, user, spend. and save. subnames |
| Obvious how ENS improves identity or discoverability | Met: rules, rulesHash, promptHash, model live on ENS; friend role is an ENS permission |
| Functional demo, no hard-coded values | Met: rules are read from ENS on every decision |
| Live demo link, video alone does not qualify | Met: Vercel link |
| Prize text: subtree of agents, delegated record rights, discovery over MCP/A2A, preferred payment | Subtree + delegated rights met (friend can write only approval records). Discovery and payment records added tonight (`pnpm ens:agentcard`). |
| Bonus: Mainnet | Not done (Sepolia only) |

### Uniswap: Build with Uniswap ($3,000)
| Requirement | Status |
|---|---|
| Public open-source repo | Met |
| FEEDBACK.md | Met |
| Uniswap Developer Feedback Form with the FEEDBACK.md link | HUMAN: submit https://developers.uniswap.org/hackathon-feedback |
| README points to contracts and lines | Met (Uniswap section) |

## Top 5 changes, ranked by judge impact per hour
1. Proof panel on each decision (HCS, ENS, tx links, live hash check). 1 h. DONE.
2. Judge mode: approve as the demo friend with no wallet or Telegram. 1 h. DONE.
3. Live stats strip on the landing page. 0.5 h. DONE.
4. ENS agent-card records (endpoint, verify URL, payment preference) for ENS discovery. 0.5 h. DONE.
5. README, video script, submission text with real measured timings. 3 h. In progress.

Skipped: ERC-8004 / HCS-14 (needs new contracts, risky tonight), mainnet ENS (cost, deadline).
Human tasks: record the video, submit the Uniswap feedback form, paste docs/SUBMISSION.md into the ETHGlobal form.

## What past finalists and partner winners did that we lack (10 showcase pages read, ETHGlobal 2026)
Read: CaaS (World Agent Kit 3rd), Aegis (Ledger 2nd), StableSettle (ENS winner), Stream Vaults (Ledger 4th), KicKoff (Hedera marketplace), Genie, Async Nakamoto (World pool), Aqua0 (1inch Continuity 1st), AgentGate (Hedera x402 gateway), CESTA (Arc road-trip agent).

| What winners did | We have it? |
|---|---|
| ENS as the agent's identity AND control surface: subname per agent, records the agent reads and updates (CaaS, Aegis pins a content hash plus verdict in ENS records, StableSettle gives each agent an ENS name) | Yes: rules, hashes, approvals live in ENS. Added agent-card records. |
| An MCP server so other agents can use the product (StableSettle, Aqua0, CESTA) | Added tonight: read-only `POST /mcp` (agent card, verify decision, stats), published as the `agent.mcp` ENS record. |
| Limits enforced on-chain, not only in the server (StableSettle spend() gate) | No. Our caps are server-side; the friend role is on-chain. Too big for tonight. |
| x402 pay-per-call, ERC-8004 identity, World ID, Ledger signing (CaaS, AgentGate, Aqua0, Stream Vaults) | No. Skipped: new contracts or partner SDKs, not safe tonight. |
| A tamper-evident verify step a judge can run (Aegis) | Yes: HCS commitment plus the Proof panel. |
| Live demo a judge can finish alone | Yes: judge mode, plus calm-market trades for an allowed Uniswap swap. |
| Clear README that maps each partner to files | Yes. |

Built from this list: the MCP endpoint (45 min). Next if time: an on-chain spend cap contract on Sepolia (several hours).
