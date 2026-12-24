#!/usr/bin/env sh

set -u

INPUT=$(cat 2>/dev/null || true)
ROOT="${CODEX_PROJECT_DIR:-.}"

command -v jq >/dev/null 2>&1 || exit 0
cd "$ROOT" 2>/dev/null || exit 0
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

field() {
  printf '%s' "$INPUT" | jq -r "$1" 2>/dev/null
}

[ -n "${CODEX_GATE_DIR:-}" ] || exit 0
umask 077
[ -z "$(git ls-files -u)" ] || exit 0
# A checkout that was never installed has nothing to run the gate with; the
# SessionStart hook already tells the agent to install.
[ -x node_modules/.bin/turbo ] || exit 0

UNTRACKED=$(git ls-files --others --exclude-standard -- . ':(exclude).env*' ':(exclude)**/.env*' 2>/dev/null)
FINGERPRINT=$({
  git diff HEAD --no-ext-diff --binary -- . ':(exclude).env*' ':(exclude)**/.env*' 2>/dev/null
  printf '%s\n' "$UNTRACKED"
  [ -n "$UNTRACKED" ] && printf '%s\n' "$UNTRACKED" | git hash-object --stdin-paths 2>/dev/null
} | shasum -a 256 | cut -d ' ' -f 1)

# Keyed on the tree state, pass or fail: an unchanged failing tree - often the
# user's own uncommitted work - is reported once, not on every later turn.
STATE="$CODEX_GATE_DIR/checked"
BASE="$CODEX_GATE_DIR/before"
if [ "$(field '.hook_event_name')" = UserPromptSubmit ]; then
  printf '%s\n' "$FINGERPRINT" >"$BASE"
  exit 0
fi
[ -r "$BASE" ] || exit 0
[ "$(cat "$BASE")" = "$FINGERPRINT" ] && exit 0
[ "$(cat "$STATE" 2>/dev/null)" = "$FINGERPRINT" ] && exit 0

export NO_COLOR=1 FORCE_COLOR=0 TURBO_UI=false
STATUS=0
run_check() {
  if ! OUTPUT=$(pnpm "$@" 2>&1); then
    STATUS=1
    printf 'Failed: pnpm %s\n' "$*"
    # Messages can contain source text. Return locations and TypeScript IDs only.
    printf '%s\n' "$OUTPUT" | grep -Eo '[a-zA-Z0-9_./-]+\.(astro|m?tsx?|m?js|json|css|yml|md)(:[0-9]+:[0-9]+|\([0-9]+,[0-9]+\))?|TS[0-9]{4,5}' | head -40
  fi
}
run_check run types
# //#hooks:test stays out: its suite runs this script, so including it would let
# a broken test fixture recurse into the real checkout.
run_check turbo run //#lint:agent //#format:check //#deps:check //#deps:format:check \
  --output-logs=errors-only --continue=dependencies-successful
# Root tasks drop out of --affected when only workspace files changed, so the
# type check runs as its own affected-scoped pass.
run_check turbo run check-types --affected \
  --output-logs=errors-only --continue=dependencies-successful
printf '%s\n' "$FINGERPRINT" >"$STATE" 2>/dev/null || true
[ "$STATUS" -eq 0 ] && exit 0

exit 2
