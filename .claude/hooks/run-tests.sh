#!/bin/bash
# Stop hook: Claude Code can only finish when the Playwright tests pass.
cd "$CLAUDE_PROJECT_DIR" || exit 0

# Nothing changed in the app or the tests? Nothing to check.
git status --porcelain -- public server.mjs data tests | grep -q . || exit 0

# Guard against an endless loop: give up after 3 blocked stops in a row.
input=$(cat)
session=$(echo "$input" | sed -n 's/.*"session_id" *: *"\([^"]*\)".*/\1/p')
count_file="/tmp/stop-hook-$session"
count=$(cat "$count_file" 2>/dev/null || echo 0)

if output=$(npx playwright test --reporter=line 2>&1); then
  rm -f "$count_file"
  exit 0
fi

if [ "$count" -ge 3 ]; then
  rm -f "$count_file"
  echo "Playwright tests still fail after 3 tries. Stopping so a person can look." >&2
  exit 0
fi
echo $((count + 1)) > "$count_file"

echo "Playwright tests failed. Fix the code (not the test) and run them again:" >&2
echo "$output" | tail -40 >&2
exit 2
