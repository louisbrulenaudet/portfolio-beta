# Codex hooks

Register events in [`.codex/hooks.json`](../.codex/hooks.json). Commands resolve the repository with `git rev-parse --show-toplevel`. Review changes in `/hooks`. Keep [guardrails](../.codex/instructions/core/guardrails.md) enforced.

## Where to Change Things

| Task | Location |
|------|----------|
| Block a new git pattern | `git/guard-destructive-git.sh` or `git/guard-secret-commit.sh`, plus a deny and an allow case in `tests/run.sh` |
| Change how a command is parsed | `lib/parse-command.sh` |
| Change how every guard reads input or reports a verdict | `lib/guard.sh` |
| Add a credential pattern for written content | `security/guard-secret-content.sh` |
| Protect another generated artifact from hand-edits | `security/guard-generated-files.sh` |
| Change what runs before the agent may finish | `quality/stop-gate.sh` |
| Warn the agent about the checkout at session start | `session/session-context.sh`, plus a case in `tests/run.sh` |
| Wire Codex events | [`.codex/hooks.json`](../.codex/hooks.json) |
| Document activation | [README.md](README.md) |

## Codex

- `codex/run.mjs` handles CLI input and output for `codex/events.mjs`. Keep stdout empty or JSON. Scope SQLite state to a private per-session directory and transact updates across processes. Never persist raw prompts, commands, patches or transcripts.
- `codex/paths.mjs` uses `pc_segments` and `pc_argv` without evaluating shell input. Send all normalized patch targets together to the generated-file guard, including both sides of moves. Scan only added content for credentials. A failed patch guard exits 2.
- `codex/rules.mjs` reads `.codex/instructions/` and workspace guides. Keep the 32 KiB cap and retain overflow for future access. Rehydrate at `SessionStart` with source `compact`. `PostCompact` cannot inject instructions.
- Add regression cases to `tests/codex.mjs`. Run checks with temporary repositories and a fake pnpm. The real stop gate runs only on a changed diff and keeps no Codex diagnostic log.

## Shell authoring conventions

- **Shebang**: `#!/usr/bin/env sh` - POSIX shell. `jq` is **required** (the old `sed` fallback was removed: it left JSON escapes intact, so `-m \"note about .env.local\"` re-split into words and produced false denials).

- Shell guards read JSON on stdin. Allow with silent stdout and exit 0. Deny with exit 2 and a reason on stderr.
- Keep sourced helpers in `lib/` non-executable. Use kebab-case names. Avoid apostrophes in comments inside command substitutions for macOS shell compatibility.
- Keep the 10 second guard timeout. Codex timeout behavior is not guaranteed. Keep the permission profile and sandbox enabled.

### Failure semantics: guards fail CLOSED

A guard that cannot evaluate must not wave a command through. Missing `jq`/`awk`, an unreadable `lib/guard.sh` or `lib/parse-command.sh`, a crash or a signal all deny with a `guard fault:` reason. Consequences to respect when editing:

- Each guard checks that `lib/guard.sh` is readable with shell builtins only (`printf`, `${0##*/}`) before sourcing it, and `guard.sh` installs the `trap` before it reads the payload or sources the parser, so a broken `PATH` still yields exit 2 rather than exit 1.
- A syntax error in a guard or in the library **denies every Bash command** until it is fixed. `pnpm hooks:test` (inside `pnpm run check` and `pnpm run ci`) runs `sh -n` on every script plus the regression table in `tests/run.sh`.
- **Parser functions must never return a non-zero status.** Guards call them as bare assignments (`gc_segs=$(pc_segments "$1")`), where `set -e` promotes that status to a guard fault - a *silent* denial of a legitimate command, not a syntax error you would notice. This is why `pc_operands` ends in an explicit `return 0`; a trailing `[ $# -gt 0 ] && shift` would otherwise fail whenever its value-taking token is last. Regression case: `git add foo.txt 2>&1` (segmentation splits at the `&`, leaving a bare `2>`) must **allow**.

Empty or absent stdin still **allows**: no payload is not evidence of wrongdoing.

### Matching discipline

Command classification is **parsed, never substring-matched**. `lib/parse-command.sh` splits on unquoted separators, identifies the segment's command word, extracts the git subcommand, and yields only pathspec operands. Secret paths are matched on the **basename** with anchored patterns.

This is not stylistic. The previous implementation used `case $CMD in *git*add*|*git*commit*)` plus a scan of every whitespace token, which denied `git commit -m "document .env.local setup"`, `git add config.env.ts`, and any command that merely *named* `guard-secret-commit.sh` - that path contains `git` followed by `commit`. When adding a rule, extend the parser or the anchored pattern list; do not add a substring test.

Unquoted backticks and `$( … )` split segments like any separator, and `guard_check` re-parses the payload of `eval …` and `sh`/`bash`/`zsh`/`dash`/`ksh -c "…"` (up to 3 levels, deeper denies). Known limits, by design: the guards do not see a substitution inside double quotes, heredocs, base64-decoded pipelines, shell aliases, `xargs` reading stdin, or `--pathspec-from-file`. Separators inside quotes are correctly ignored; a newline inside a quoted argument is folded to a space. The permission profile and the sandbox are the layers that do not depend on parsing.


## Stop gate

The Node handler skips plan mode and retries. The shell compares the diff with the prompt baseline and last checked tree in the private session folder. Skip unresolved conflicts and missing dependencies. Keep the hook suite out of the stop gate to prevent recursion. Run affected type checks separately because affected filtering can omit root tasks.

### Content guard

`security/guard-secret-content.sh` is the other direction of the path-based permission rules: it catches a real key pasted into an ordinary source file. Three constraints hold it in shape:

- **`PreToolUse`, never `PostToolUse`.** A post-edit hook cannot undo the write - the credential would already be on disk, in the editor buffer, and in any backup. Blocking beforehand is the only point at which it never lands.
- **Only high-signal literal prefixes** (`AKIA`, private-key blocks, `ghp_` / `github_pat_`, `sk-ant-`, the prefixed Cloudflare `cfk_` / `cfut_` / `cfat_` / `cfast_` and Sentry `sntrys_` formats, ...). There is deliberately no entropy or `password = ...` heuristic, and no bare Cloudflare-token shape: an earlier audit found that over-broad matching denied legitimate edits (minified JS, content hashes, base64), and a false denial on every edit is worse than the gap.
- **The reason names the pattern and line numbers only.** The matched text is never echoed, so the secret is not copied into the transcript, the debug log, or any hook log.

## Contribution

- Keep guard scripts in `hooks/`. Update the wiring, tests and documentation together.
- Never weaken secret or destructive Git protection without explicit user approval.
- Run `pnpm hooks:test` and add a deny and an allow case for each guard rule. Never paste literal credentials into fixtures.
