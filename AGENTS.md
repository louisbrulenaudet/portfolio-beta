# Monorepo Agent Instructions

The portfolio uses pnpm, Turborepo, Astro 7 and Tailwind CSS v4. Read the target workspace's `AGENTS.md`. Start with [setup](README.md#getting-started). Check `node -v` against `.nvmrc` (Node 26 ≥ 26.12.1) and `pnpm -v` against the exact root pin. Use existing tools. Run `pnpm install --frozen-lockfile --prefer-offline` before Turbo in each fresh checkout. Start all apps with `pnpm dev`. Use the harness for background servers, never a bare `&`, and stop them afterward.

## Boundaries

| Prefix | Role and production surface |
|---|---|
| `worker-api` | Single public Hono HTTP gateway. Keep its name. |
| `worker-*` | Business logic via service binding RPC only. May also consume queues. |
| `queue-*` | Queue-only consumer, no public HTTP. |
| `webhook-*` | Public HTTP callbacks from external providers. |
| `mcp-*` | Public MCP over SSE or streamable HTTP. Tools use RPC. |
| `front-*` | Astro calls the gateway over HTTP only. |

- Never import an app or its config. Bind Workers by name. One `worker-*` or `queue-*` owns each database, its binding and `src/db/`. Others use RPC or queues.
- Follow [Create a new Worker](README.md#create-a-new-worker), rules `backend/workers-config`, `backend/ports` and `core/boundaries`. Give each workspace a tagged `turbo.json` extending `//` and an `AGENTS.md`. Run `pnpm install` before Turbo.
- Mount HTTP routes from `apps/worker-api/src/routes/` in `src/index.ts`. Put Zod contracts in `packages/dtos-common/src/{api,rpc,queue,webhook}/`, shared enums in `packages/enums-common`, local enums in `src/enums/` and shared middleware in `packages/hono-middleware`. Register middleware per app. Only the gateway mints `X-Request-Id`. Update both apps for HTTP contract changes.
- Follow `apps/front-app/AGENTS.md` for Astro. Build with `astro build && vite build`. The asset Worker handles blog negotiation and reports.
- Use `catalog:` for all third-party dependencies in `pnpm-workspace.yaml` and `workspace:*` for internal packages.

## Security and operations

- Never commit, push or perform destructive operations without an explicit request. Never publish to npm or push tags manually. Production and Worker Previews are operator-only. Preview bindings reach production. Follow `ops/cd` and `ops/previews` for the paused workflows.
- Keep `SKIP_ENV_FILES=1`. Never read denied files. Worker secrets belong in the shell or gitignored local `.env`. Never use `.dev.vars`. Only public `PUBLIC_*` values belong in frontend env files.
- Use package scripts or `pnpm --filter=<app> exec cf` with the typed `cloudflare.config.ts`. Never use global cf, run `cf auth login`, or let autoconfiguration rewrite files. Follow skill `cf`. Use `pnpm exec cf cli search` with action and resource type only. Check help, schema, dry-run and force semantics first. Reserve Wrangler for tail and operator preview secrets.
- For shipped changes or runtime catalog updates follow `ops/changesets` and skill `changeset`. Name affected apps only. Stage the changeset before `pnpm release:check`. Tests, docs and tooling need none. See [release guide](.changeset/README.md).

## Verification

- Run Turbo from the root with `--filter=<pkg>` or `--filter=...pkg...`. Never combine `-w` and `--filter`. Raw package scripts bypass task dependencies. Follow `core/turborepo` and `quality/lint-config`.
- Tests live in `apps/<app>/tests/`. Apply `quality/testing` before writing tests. Run `pnpm turbo run test --filter=<ws>` or `pnpm --filter=<ws> exec vitest run tests/<path>.test.ts`. Follow skill `run-app` for local checks.
- Run lint, format and syncpack from the root. Generate Worker types with `pnpm types` before standalone lint in fresh checkouts. After config changes to Workers run `pnpm types` then `pnpm check-types`. Use `pnpm lint:fix` to iterate and finish with `pnpm lint:agent`. Read only its output. Follow `quality/code-style` for suppressions.
- Rerun the failing task while fixing it. Keep Turbo cache reads enabled unless fresh execution matters. Use `pnpm run verify:affected` for affected type checks and tests, `pnpm run verify:fast` for static checks and `pnpm run ci:affected` for broader integration checks. Inspect the selection with `--dry` on `verify:affected` and use an explicit workspace filter if an expected task is absent.
- Spelling, Knip and jscpd are separate diagnostics. Never blanket-ignore findings.
- If Playwright reports a missing browser, run `pnpm --filter=front-app exec playwright install --only-shell chromium` from the repository root and retry the failed check. Keep the Codex browser cache inside the workspace.
- Before finishing or opening a PR run `pnpm run ci` or `pnpm run ci:agent`. In restricted environments try `ci:agent` first. If loopback, env files or DNS block it, run `pnpm run ci:sandbox` and report outstanding checks. This covers only part of CI.

## Agent workflow

- Inspect files before editing. Use `apply_patch` for manual edits. Keep scratch files outside the checkout. Never relax approvals or add broad command prefixes to reduce prompts.
- Batch independent reads. Use `git cat-file --batch` for multiple Git objects and `rg` for searches across files.
- Check requested versions in `pnpm-workspace.yaml`, resolutions in `pnpm-lock.yaml` and installed direct dependencies with `pnpm --filter=<ws> list <pkg> --depth=0`. Reserve registry requests for remote information such as releases and advisories.
- Use background tasks for long checks. Continue independent work and collect results before reporting. Prefer completion notifications. When polling is necessary, bound retries and omit the final sleep.
- `.codex/hooks.json` loads scoped rules and guides. If context is incomplete, read `.codex/instructions/core/guardrails.md` and `.codex/instructions/quality/{simplicity,reporting}.md`, then workspace guides and matching rules. Read deferred instructions before editing. Reassess paused patches.
- For agent configuration read `.agents/skills/monorepo-agent-setup/SKILL.md`, `hooks/AGENTS.md` and `core/agent-instructions`. Keep review skills human-invoked.
- Prefer `openaiDeveloperDocs`, `astro-docs` and `cloudflare-docs` for their stacks. Send only generic queries, never repository content or secrets. Filter long documents and tool output to relevant excerpts. Prefer direct commands and tool sessions over repeated shell setup, redirection or temporary scripts.
- Plan uncertain or multi-file changes. Use skills for repeatable procedures. Keep small, sequential and shared-state work in the main thread. Delegate independent parallel exploration to `explorer` or source checks to `docs-researcher`. Ask `reviewer` for risky changes. Respect the session limit in `.codex/config.toml`. Use the third slot only for independent work that would otherwise delay the task. They inherit permissions and follow read-only instructions. Only the main thread edits, verifies findings and runs the delivery gate.
