---
name: monorepo-agent-setup
description: "Use when changing Codex instructions, hooks, permissions, skills, MCP or subagents in this repository."
disable-model-invocation: true
---

# Codex setup

- `.codex/config.toml` holds workspace and audit permissions, auto-review, shell environment, subagent limit and documentation MCPs. Keep personal MCP paths and primary model preferences in the user profile. Set role-specific models and efforts in `.codex/agents/`.
- `.codex/hooks.json` wires shared guards and `hooks/codex/`. Read [activation and verification](../../../hooks/README.md#local-codex) for worktree behavior, compaction and limits. Read project rules from `.codex/instructions/`. Keep `.codex/rules/` for command policies.
- `.codex/agents/` contains explorer, documentation, planning, verification, bundle analysis and review roles. Reuse shared skills and preserve `allow_implicit_invocation: false` where present.

## Content taxonomy (what belongs where)

Put instructions in the layer that matches how often agents need them. Path-scoped rules save context; rules without `paths` cost the same as root `AGENTS.md`.

| Layer | Put here | Examples |
|-------|----------|----------|
| Root [`AGENTS.md`](../../../AGENTS.md) | Always-on project map for almost every task | Overview, worker prefixes, where-to-put, essential pnpm scripts, architecture decision bullets, pointers |
| Path-scoped rules | Only when editing matching files | Ports / `inspectorPort` / `strictPort`, Worker secrets (`bindings.secret()`), contract workflow, oxlint style, TSConfig presets |
| Nested app/package `AGENTS.md` | Package-local workflows | `apps/front-app`, `worker-api`, `dtos-common` |
| Skills | Deep / on-demand procedures | `monorepo-agent-setup`, `turborepo`, `hono`, review skills |
| [`README.md`](../../../README.md) | Human-facing docs | Architecture diagram, onboarding, scaffold checklist, human-only `/review` and `/review-stack` usage |

Do **not** duplicate path-scoped or linter detail in root `AGENTS.md`. Prefer a one-line pointer to the owning rule, skill, or README.


## Maintenance

1. Edit each Markdown rule once in `.codex/instructions/`. Keep its optional `paths:` list of double-quoted globs. Follow [agent instructions](../../../.codex/instructions/core/agent-instructions.md).
2. Keep shell guards under `hooks/` and register events in `.codex/hooks.json`. Read [hooks/AGENTS.md](../../../hooks/AGENTS.md) and run `pnpm hooks:test`.
3. Install skills in `.agents/skills/` and update `skills-lock.json` where applicable. Prefer approved dependency skills linked by pnpm.
4. Keep public documentation MCP servers in `.codex/config.toml` and personal settings outside the repository.
5. **Review skills:** two skills with the same shape - a protocol in `SKILL.md`, one reference file per unit whose frontmatter is the registry, one parallel subagent per selected unit, verification in the main thread, one reply with `C`/`I`/`O`/`V` IDs (`/review` adds `H` for hardening) answered by `fix` / `accept`. Both run from the main thread (no `context: fork`, because they fan out), write no files, and set `disable-model-invocation: true`: **only a human can run them**, so they cannot be preloaded into a subagent `skills:` field - reviewers get file paths instead. **`/review`** checks our code and design by domain: `review/domains/<id>.md` (`id`, `summary`, optional `applies_when`; body Ground truth, Scope, Probe, Axes, Critical when, Overlaps, Accepted, optional Extra output), the shared contract `review/reviewer.md` (finding definition, evidence bar, severity, return block), run by the read-only `reviewer` subagent. **`/review-stack`** checks third-party tools against their current docs: `review-stack/deps/<dep>.md` (`id`, `summary`, `families`, `packages`, `paths`), with `review-stack/scripts/preflight.mjs` resolving selectors (including `changed`, and `bumped`, which narrows hunters to the changelog window of a catalog bump) and printing the version snapshot; it mandates ground-truth retrieval (documentation MCP collector → official domains → changelogs) and cites a source per finding. To cover a new domain or tool, add one file; never a new skill directory or table row. The `tests` and `simplicity` domains are the audit halves of rules `quality/testing` and `quality/simplicity`, and the `security` domain reads the vendored `security-audit` companions by path (never edits them). `pnpm` also sets `disable-model-invocation: true`; `front-vitest` stays model-invocable because the `tests/front-astro` rule points at it.

## Agent guides (apps / packages)

| Focus | Guide |
|-------|-------|
| pnpm workspaces | `.agents/skills/pnpm/SKILL.md` |
| Astro portfolio | `apps/front-app/AGENTS.md` |
| HTTP gateway | `apps/worker-api/AGENTS.md` |
| Zod DTOs | `packages/dtos-common/AGENTS.md` |
| Shared value sets | `packages/enums-common/AGENTS.md` |
| Shared Hono middleware | `packages/hono-middleware/AGENTS.md` |
| TS presets | `packages/typescript-config/AGENTS.md` |
| Agent hooks | `hooks/AGENTS.md` |
