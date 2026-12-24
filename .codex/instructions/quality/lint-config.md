---
paths:
  - ".oxlintrc.json"
  - ".oxfmtrc.json"
---

# Lint and Static-Analysis Config

Use `.oxlintrc.json` for lint and `.oxfmtrc.json` for formatting.

## oxlint

- `denyWarnings: true`: any warning fails CI.
- `typeAware: true`, but oxlint's experimental `options.typeCheck` stays off: type checking stays with tsc (`turbo run check-types`), which keeps Turbo's per-package caching and `--affected`.
- `respectEslintDisableDirectives: false` with `reportUnusedDisableDirectives: "error"`: `eslint-disable*` comments are ignored, and any stray one fails CI.
- `typescript/ban-ts-comment` rejects `@ts-ignore` and `@ts-nocheck` and allows `@ts-expect-error` only with a description ([comments.md](comments.md)): a bare suppression would turn `check-types` green with no gate objecting.
- Run OXC at the repository root so the Tailwind entry point resolves. Use `pnpm lint:agent` for diagnostics.
- The pre-commit hook and CI check Astro scripts. Keep template diagnostics in `astro check`.

## oxfmt

- Oxfmt sorts imports and Tailwind classes, including string arguments to `cx()`. Keep editor import organizers off so saving preserves the same order as CI.
- Markdown is formatted natively, except the agent-loaded files `ignorePatterns` lists: padded tables cost context on every load.

## better-tailwindcss

- Runs as an oxlint JS plugin on `apps/front-*/src/**/*.{ts,tsx}`; `entryPoint` points at `apps/front-app/src/styles/global.css` so the theme is known.
- Enabled, all `error`: `enforce-canonical-classes`, `no-concatenated-classes`, `no-conflicting-classes`, `no-deprecated-classes` (catches v3 names in v4), `no-duplicate-classes`, `no-unknown-classes`, `no-unnecessary-whitespace`. The four that need the theme: `enforce-canonical-classes`, `no-conflicting-classes`, `no-deprecated-classes`, `no-unknown-classes`. `no-unknown-classes` is the strongest guard for AI-authored markup.
- `enforce-consistent-class-order` stays **off**: `oxfmt` owns ordering through `sortTailwindcss.stylesheet` (the `prettier-plugin-tailwindcss` algorithm, resolved relative to `.oxfmtrc.json`, so CWD-independent), and the two must not disagree.
- `enforce-consistent-line-wrapping` stays **off**: `oxfmt` owns JS/JSX layout, and the two would fight over `className` wrapping.
