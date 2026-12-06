# AGENTS.md — rules for every AI on this repo

Claude Code reads this through `CLAUDE.md`. Codex reads it directly. Humans read it too.

## Project
**SecondThought**: AI agents that protect a user from impulse spending and impulse trading, and move the money not wasted into savings.
Full plan: `docs/SPEC.md`. Current state: `docs/CONTEXT.md`.

Hackathon: ETHGlobal Agentic Markets, **From Scratch** track. All code is written during the event (from 3 Dec 2026, 10:30 PM IST).

## Folder ownership
Each folder has a default owner. Anyone may edit any folder through a PR. `shared/` changes need a PR labeled `contract-change` and a message to the team.

| Folder | Owner | AI |
|---|---|---|
| `shared/`, `server/agents/`, `server/uniswap/`, `server/mock/`, `docs/`, root files | Shantanu | Claude |
| `server/` (all else), `contracts/` | Dhruva | Claude Code |
| `web/`, `ens/` | Tanishqa | Codex |

Note: this table is the original plan. In practice the team used Claude and Claude Code; see AI_USAGE.md for the accurate account.

## The contract
- `shared/types.ts` is the contract between all parts. Change it only through a PR labeled `contract-change`, and tell the team in the group chat.
- Small, backward-compatible changes are fine. Do not merge a contract change until the other owners have seen it.
- Until the real server works, build against the mock: `pnpm mock` (port 8787).

## Session start
1. `git pull`
2. Read `docs/CONTEXT.md`
3. Run `bash scripts/status.sh`
4. Read your task: `gh issue view <n>`
5. Make a short plan before you write code.

## Session end
1. `pnpm typecheck` passes.
2. Commit in **small steps** (see Commits).
3. Push, and open or update the PR using the template. Fill **"What other AIs must know"**.
4. Comment on the issue with what changed.
5. If the project state changed, **rewrite** `docs/CONTEXT.md` (keep it under 60 lines). Do not append history.
6. New decision? Add one line to `docs/DECISIONS.md`.

## Commits (ETHGlobal disqualifies large single commits)
- Commit often: one logical change per commit, about every 30–60 minutes of work.
- Never commit a whole feature in one commit.
- Format: `type(area): message` — types: feat, fix, chore, docs, test, refactor.
- Last line of every commit message: `AI-Assisted: claude | claude-code | codex | none`
- Never add Co-Authored-By lines or "Generated with Claude Code" / AI tool footers to commits or PRs. Use only the AI-Assisted trailer.
- Work on a branch: `<name>/<issue-number>-<short-name>`, for example `dhruva/7-defi-action`.

## Safety
- No private keys, seeds or API keys in the repo. Use `.env` (ignored) and add the variable name to `.env.example`.
- Repo stays public and open source.

## Stack
TypeScript, pnpm workspaces, Next.js (web), Node (server), viem (Sepolia/ENS/Uniswap), Hedera SDK / Agent Kit (Hedera).

## Prompts
Save important agent prompts and planning prompts in `docs/prompts/`. ETHGlobal judges must see how we directed the AI.
