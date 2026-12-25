# Codex hooks

[Project hooks](../.codex/hooks.json) load scoped instructions, guard Git operations and patches, and check changes at the end of a turn. Human commits use the Vite+ pre-commit hook described in the [root README](../README.md).

Run `pnpm hooks:test` after changes. See [AGENTS.md](AGENTS.md) for the implementation and test conventions.

## Local Codex

These settings target local Codex on macOS and Linux. Checked against Codex CLI 0.179.0 and the OpenAI documentation on 2026-12-21.

### Activate and verify

1. Use Node 26, the pinned pnpm and `jq`. Select the [local environment](../.codex/environments/environment.toml) in Codex desktop for worktree setup. For manual worktrees run `pnpm install --frozen-lockfile --prefer-offline` before Turbo. Keep each checkout’s credentials separate.
2. Open the repository as a trusted project. Review the commands and the scripts behind them in `/hooks` or **Settings → Hooks**. Approve only the definitions you reviewed. Repeat after definition changes. Linked worktrees can take hook definitions from the main checkout. If the count is zero, check that checkout's `.codex/hooks.json` first.
3. Start a fresh session. Ask Codex to read `apps/worker-api/src/routes/health.ts` and identify applicable instructions. Run `/compact` and check the active guide again. Use `pnpm hooks:test` to test injection without trusting hooks.

Project [permissions](https://learn.chatgpt.com/docs/permissions) extend `:workspace`. Keep older `sandbox_mode` settings and `--sandbox` overrides out of sessions using this profile because they supersede the profile. The profile denies credential files, including `.env.*` examples. Commands have no general network access. [Auto-review](https://learn.chatgpt.com/docs/sandboxing/auto-review) handles eligible escalations and can decline them. A `prompt` command rule can go to auto-review. The requirement for an explicit human request before commits or pushes is also in the project instructions.

[Cloudflare Docs](https://docs.mcp.cloudflare.com/mcp) exposes only its search tool. Use existing Context7 and Firecrawl installations for public documentation. If `firecrawl-local mcp` fails with `EBADDEVENGINES` here, set `cwd` in the personal `[mcp_servers.firecrawl]` table to the absolute path of a user-owned directory outside npm projects, such as your Cargo home. Check with `codex mcp get firecrawl` and restart Codex. Never put personal paths or credentials in the template.

### How context is restored

[Codex builds its AGENTS.md chain at startup](https://learn.chatgpt.com/docs/agent-configuration/agents-md). The [hook lifecycle](https://learn.chatgpt.com/docs/hooks) supplies the remaining project instructions. `SessionStart` injects rules without paths. Explicit prompt paths and common shell reads select matching rules and workspace guides. On `apply_patch`, a new instruction pauses the edit so the model can reassess it. A blocked secret or generated file must be corrected before retrying.

After manual or automatic compaction, `SessionStart` with source `compact` restores the base and recent matches. Each response carries complete documents up to 32 KiB and names deferred documents. The handler limit is 12,000 tokens. The next matching access can load deferred guidance. The private temporary SQLite file holds only context hashes, instruction IDs and fingerprints in access order. Reads that preserve both order and fingerprints leave the database unchanged. Without a transcript or agent identifier only the latest anonymous turn is retained. `SessionEnd` removes session state. A later cold resume rebuilds the base and discovers scope on access.

Shell matching is best effort. Computed paths, arbitrary programs, direct app actions and writes outside `apply_patch` can escape detection. Follow the fallback in the root guide whenever instructions are missing. Review trusted script changes and keep the sandbox enabled.

### Everyday workflow

Keep the primary model and reasoning effort in personal settings. Role files select their own models. Start a new thread for independent tasks. Use `/compact` when continuing a long task, and keep only relevant tool results. Check `/status` and compare usage per completed task, including follow-up corrections.

Start a fresh Codex session at the portfolio root after permission changes. The `monorepo` profile enables local services, the npm registry and Playwright downloads through the network proxy. Run `pnpm --filter=front-app exec playwright install --only-shell chromium` from the root to populate the workspace browser cache, then run `pnpm run ci:agent`. Host restrictions can still block local listeners or Chromium.

For a read-only shell review select the `audit` permission profile in the parent session. It inherits the repository's file exclusions and removes workspace and temporary write grants. The shell sandbox does not control remote connectors or trusted hooks. Review their permissions separately.

Linux snapshots matching deny rules at process startup. The 2,048-level bound covers even single-character directories within a 4,096-byte path. Restart long-running processes after creating sensitive files. Keep secrets outside the checkout whenever possible.

The [command rules](../.codex/rules/monorepo.rules) match literal prefixes. Update workspace paths and selectors when adding apps or packages. Validate decisions with `codex execpolicy check -r .codex/rules/monorepo.rules -- pnpm --filter=front-app run deploy`. Use the app's `deploy:check` script for local dry runs. A direct `cf deploy` prefix is forbidden even with trailing flags.

For substantial work give the goal, relevant files, constraints and acceptance checks. Use Plan mode for ambiguous or cross-package changes. Use [skills and focused instructions](https://learn.chatgpt.com/guides/best-practices) for repeatable workflows. Reserve [subagent slots](https://learn.chatgpt.com/docs/agent-configuration/subagents) for independent research or review. Each consumes tokens and inherits the parent's permissions. The primary agent edits and verifies the diff.

The stop check compares the tree with the prompt baseline and the last checked state. It skips Plan mode, unresolved conflicts and repeat attempts. A failure requests one follow-up. Run the full delivery gate in `AGENTS.md` before reporting completion.
