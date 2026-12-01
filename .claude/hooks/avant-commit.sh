#!/bin/sh
# Hook Claude Code (PreToolUse Bash) : avant un `git commit`, lance les mêmes vérifications
# que le hook git pre-push. En cas d'échec, le commit est bloqué et la fin du journal renvoyée à Claude.
grep -q 'git commit' || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
log=$(.githooks/pre-push 2>&1) && exit 0
echo "Vérifications en échec, commit bloqué :" >&2
echo "$log" | tail -40 >&2
exit 2
