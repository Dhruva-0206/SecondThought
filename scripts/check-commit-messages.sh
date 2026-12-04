#!/usr/bin/env bash
# CI: fails if any commit in <base>..<head> has a Co-Authored-By / "Generated with" / Claude-Session line.
set -euo pipefail
range="${1:?usage: check-commit-messages.sh <base>..<head>}"
tmp="$(mktemp)"
fail=0
for c in $(git rev-list "$range"); do
  git log -1 --format=%B "$c" > "$tmp"
  if ! bash .githooks/commit-msg "$tmp" 2> /tmp/hook.err; then
    echo "Bad commit message in $(git log -1 --format='%h %s' "$c"):" >&2
    cat /tmp/hook.err >&2
    fail=1
  fi
done
exit $fail
