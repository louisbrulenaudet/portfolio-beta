---
paths:
  - "packages/typescript-config/**"
  - "**/tsconfig*.json"
---

# TypeScript Config Presets

Shared presets live in `@repo/typescript-config`. Apps and libraries **extend** a runtime preset and never fork compiler options. The preset JSON is the source of truth for which options are set; this rule covers what the JSON cannot say. Changing a shared preset is a monorepo-wide breaking change.

| Preset | For | Runtime shape |
|--------|-----|---------------|
| `strict.json` | never extended directly | shared strict core; the flags that change how code is written are in [code-style.md](code-style.md) |
| `library.json` | cross-runtime JIT libraries (extends `strict`) | `lib: es2023`, no DOM or Worker globals; `noEmit` + incremental `tsBuildInfoFile` |
| `workers.json` | Worker apps | thin role alias of `library.json` |
| `vite-node.json` | Vite build-time config only (extends `strict`) | `types: ["node"]`, no DOM; `noEmit` |
| `tests.json` | **mixin** appended after a runtime preset | no `lib` / `target`; tests tsbuildinfo path, `tests/` + `src/` include, exclude |

## Root tooling

Use the pinned TypeScript 7 compiler for root scripts and Workers. Astro uses its own compatible TypeScript catalog entry and `astro/tsconfigs/strict`.

## Deliberate omissions

- **No preset-level `types` for Workers.** `types` defaults to `[]` since TS 6, so a Worker app sets no `types` and includes `cloudflare.config.ts` and `.cloudflare/types`: the generated file carries `Env` and the workerd runtime types, and no visible `@types/*` auto-loads - `@types/node`, installed for `vite.config.ts`, would put Node globals on Worker code. Runtime types come from `cf workers types`, never the shared preset; add `@cloudflare/workers-types` only for a shared library with no `cloudflare.config.ts`. `allowImportingTsExtensions` lives in `library.json` and `vite-node.json` (all `noEmit`): `cloudflare.config.ts` imports its entrypoint as `./src/index.ts`, and `@repo/enums-common` imports its own modules with `.ts` extensions so Node can load it natively from `cloudflare.config.ts`.
- **`isolatedDeclarations` is off**: `@repo/dtos-common` uses schema-first inference (`z.infer<typeof Schema>`), and the flag would demand a hand-written duplicate type on every exported schema ([contracts.md](../contracts/contracts.md)).

## Typecheck model (no project references)

- Internal packages are Just-in-Time: `exports` point at source `.ts`, with no declaration emit. Typecheck is `tsc --noEmit` per package, orchestrated by Turborepo's transit node. Never add Project References, `composite`, or a root solution `tsconfig.json`: Turborepo owns the graph.
- Check Astro templates with `astro check` and the asset Worker with `tsc -p tsconfig.worker.json --noEmit`. The gateway separates build tooling into `tsconfig.node.json`.
- Tests are a separate project per package at `tests/tsconfig.json`, with array `extends`: the package's own base first, then `@repo/typescript-config/tests.json`. Keep that path and filename: editor lookup walks up for a file named exactly `tsconfig.json`, and each root config includes `src/**` only, so a root-level `tsconfig.test.json` would leave test files in no project (IDE breaks while `tsc -p` in CI still passes).
- `include` replaces rather than merges across `extends`, so a package adding roots (`.cloudflare/types`) respells the full list with `${configDir}` prefixes.

## Editing rules

- Extend, don't fork: `"extends": "@repo/typescript-config/…"`, adding only the overrides you must (typically `compilerOptions.types` and `include`). Never copy compiler options into an app, and never set `strict: false` to clear errors.
- Keep presets path-agnostic with `${configDir}`: never hardcode paths, and never add `paths` or `imports` to a shared preset.
- Keep DOM and Node globals out of Worker presets.
- Follow each workspace’s TypeScript catalog entry.
- Verify repo-wide: `pnpm check-types` from the repo root, and every app still passes.


Use `@/` for the frontend source alias defined in its own tsconfig.
