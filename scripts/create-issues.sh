#!/usr/bin/env bash
# Creates the labels and the starter backlog (docs/SPEC.md section 9.8). Run once.
set -euo pipefail

# Re-running would create every issue a second time.
if [ -n "$(gh issue list --state all --label task --limit 1 --json number --jq '.[].number' 2>/dev/null)" ]; then
  echo "Backlog already exists (issues labeled 'task' found). Not creating anything." >&2
  exit 1
fi

for l in "owner:shantanu" "owner:dhruva" "owner:tanishqa" "ai:claude" "ai:claude-code" "ai:codex" "contract-change" "blocked" "nice-to-have" "task"; do
  gh label create "$l" --force >/dev/null
done

mk() { # title owner ai deps files done
  gh issue create --title "$1" --label "task,owner:$2,ai:$3" --body "**Goal:** $1

**Owner:** $2 + $3

**Files you may change:** $5

**Contract used:** shared/types.ts

**Done when:**
- [ ] $6
- [ ] \`pnpm typecheck\` passes

**Depends on:** $4

**Notes:** See docs/SPEC.md." >/dev/null
  echo "created: $1"
}

mk "Check: Hedera Agent Accounts, Scaffold-HBAR, a DeFi protocol on testnet" dhruva claude-code none "docs/DECISIONS.md" "3 answers written in docs/DECISIONS.md"
mk "Check: ENSv2 Enhanced Access Control on Sepolia" tanishqa codex none "docs/DECISIONS.md" "How to give the friend edit rights on one record, written in docs/DECISIONS.md"
mk "Check: which testnets the Uniswap API supports" shantanu claude none "docs/DECISIONS.md" "Chosen testnet and method written in docs/DECISIONS.md"
mk "Hedera accounts (user, Spend agent, Save agent) + first transfer" dhruva claude-code "Hedera check" "server/hedera/" "One transfer visible on HashScan"
mk "Savings goal + DeFi action on BLOCK_AND_SAVE" dhruva claude-code "Hedera accounts" "server/hedera/, contracts/" "A BLOCK_AND_SAVE moves funds and does a DeFi action, tx on HashScan"
mk "HCS topic + hashed commitments + reader" dhruva claude-code "Hedera accounts" "server/hedera/" "Each decision posts a commitment; reader returns them"
mk "Real server endpoints that match shared/types.ts" dhruva claude-code "DeFi action, HCS" "server/" "Web app works with NEXT_PUBLIC_API_URL pointing to the real server"
mk "Web app shell + Setup page (mock)" tanishqa codex "contract + mock" "web/" "User can set budget, goal, friend"
mk "Shop page + decision view with Spend/Save debate (mock)" tanishqa codex "contract + mock" "web/" "Buy shows the decision and both agent messages"
mk "Friend page: approve / refuse (mock)" tanishqa codex "contract + mock" "web/" "Friend sees pending requests and can approve or refuse"
mk "History + stats page (mock)" tanishqa codex "contract + mock" "web/" "Shows past decisions, amount saved, HashScan links"
mk "ENS: parent name, spend./save. subnames, records, rules hash" tanishqa codex "ENS check" "ens/" "Names resolve on Sepolia; app reads records live"
mk "ENS: friend role (Enhanced Access Control) + role test script" tanishqa codex "ENS names" "ens/" "Script proves the friend can edit only the approval record"
mk "Decision engine: rule layer + tests" shantanu claude "contract" "server/agents/" "Rules return ALLOW / BLOCK_AND_SAVE / NEEDS_APPROVAL with tests"
mk "Spend/Save agent prompts + LLM module + prompt hash" shantanu claude "rule layer" "server/agents/, docs/prompts/" "Each decision has both agent messages; LLM can only make it stricter"
mk "FOMO data: price change, volatility, trade count" shantanu claude "Uniswap check" "server/uniswap/" "Function returns the FOMO inputs for a token"
mk "Uniswap swap for ALLOW trades" shantanu claude "FOMO data" "server/uniswap/" "An allowed trade makes a swap; tx link in the decision"
mk "Trade page (mock)" tanishqa codex "contract + mock" "web/" "User picks a token and amount and sees the decision"
mk "Switch web app from mock to the real server" tanishqa codex "Real server endpoints" "web/" "All pages work with the real server"
mk "Deploy the web app (Vercel)" tanishqa codex "Switch to real server" "web/" "Public live link works in a fresh browser"
mk "README, AI_USAGE.md, FEEDBACK.md, measured results" shantanu claude none "README.md, AI_USAGE.md, FEEDBACK.md, docs/" "All sections complete"
