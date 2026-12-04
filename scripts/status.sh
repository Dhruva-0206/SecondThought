#!/usr/bin/env bash
# Prints the current team state from GitHub. Run at the start of every session.
set -euo pipefail

echo "== Open issues by owner =="
for who in shantanu dhruva tanishqa; do
  echo "-- $who"
  gh issue list --state open --label "owner:$who" --limit 30 \
    --json number,title,labels --template '{{range .}}#{{.number}} {{.title}}{{"\n"}}{{end}}' || true
done

echo
echo "== Open PRs =="
gh pr list --state open --limit 20 \
  --json number,title,headRefName --template '{{range .}}#{{.number}} {{.title}} ({{.headRefName}}){{"\n"}}{{end}}' || true

echo
echo "== Last 5 merged PRs: what other AIs must know =="
for n in $(gh pr list --state merged --limit 5 --json number --jq '.[].number'); do
  echo "-- PR #$n"
  gh pr view "$n" --json body --jq '.body' \
    | awk '/What other AIs must know/{f=1;next} /Not done/{f=0} f' | sed '/^\s*$/d' || true
done
