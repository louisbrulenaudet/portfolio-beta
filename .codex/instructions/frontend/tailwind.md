---
paths:
  - "apps/front-*/src/**/*.{astro,ts,css}"
---

# Tailwind CSS v4

CSS-first v4: there is no `tailwind.config.js` / `postcss.config.js`. Motion and interaction depth: skill `ui-ux-design-best-practices`. Lint configuration: [lint-config.md](../quality/lint-config.md).

## Engine and source detection

- Use `src/styles/global.css` as the CSS entry. Astro runs `@tailwindcss/vite`. Keep source paths relative to the stylesheet and include Astro components, scripts and content.
- Register a workspace package only when it ships Tailwind classes this app renders, pointing at its real source (`@source "../../../packages/<pkg>/src";`), not the `node_modules` symlink. `@repo/dtos-common` / `@repo/enums-common` are class-free: never add them.
- `@source not "<path>";` excludes a large non-Tailwind directory. `@source inline("...")` safelists classes that never appear as literals - a last resort; prefer static strings.

## Tokens: `@theme` vs `:root`

- `@theme` only for a value that must generate a utility or variant, i.e. one in a Tailwind namespace (`--color-*`, `--spacing-*`, `--font-*`, `--radius-*`, `--shadow-*`, `--ease-*`, `--animate-*`, `--breakpoint-*`). `@theme` is top-level only (no nesting under selectors or media). Every other custom property stays in plain `:root` (e.g. `--health-glow-color`).
- `@keyframes` for an `--animate-*` token nest inside `@theme`, so they travel with the token.
- `@theme inline` when a token's value is itself a `var(...)` (semantic theming), so the utility resolves per scope instead of baking in one value.
- Font stacks are tokens (`@theme { --font-sans: ... }`, which preflight applies to `html`), never `font-family` on `:root`.

## Theming and dark mode

- Never hardcode a single-theme palette: `text-slate-200` / `bg-white/5` assume one background and become unreadable on the other scheme. With `color-scheme: light dark`, colors must adapt in both.
- Pattern: raw values in `:root` plus a dark scope, re-exposed as semantic `@theme inline` tokens that components use in both themes; add `--card` / `--border` / `--muted-foreground` / `--primary` the same way:
  ```css
  :root { --background: oklch(1 0 0); --foreground: oklch(0.145 0 0); }
  @media (prefers-color-scheme: dark) {
    :root { --background: oklch(0.13 0 0); --foreground: oklch(0.985 0 0); }
  }
  @theme inline {
    --color-background: var(--background);
    --color-foreground: var(--foreground);
  }
  ```
- `dark:` follows `prefers-color-scheme`. A manual class/attribute toggle declares the strategy once: `@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));`.

## Custom styles

- `@apply` lives only in the global `index.css`, base element styles in `@layer base`; no per-feature `.css` files that `@apply`.
- `@layer base` holds true global resets only (`body`, `a`, …). Keep layout and heading utilities on the Astro components.
- New reusable utilities → `@utility name { ... }` (works with variants); new variants → `@custom-variant`.
- Every CSS loop takes `motion-safe:` (or `motion-reduce:` to stop it). Keep auto-playing motion under 5 s (finite iterations): a longer loop needs an on-page pause control under WCAG 2.2.2, which `prefers-reduced-motion` alone does not satisfy.
- A separately bundled stylesheet (CSS module, scoped `<style>`) that uses `@apply` / `@variant` must first `@reference "<entry>.css";` - but prefer plain `var(--color-*)` there, because `@reference` reprocesses the file and slows builds.

## Classes in components

- Compose conditional utilities with Astro `class:list`. Extract repeated markup into components.
- Avoid conflicting utilities. Tailwind applies stylesheet order, regardless of the order of tokens in a class attribute.
- Use existing tokens in `src/styles/global.css` and complete class strings. Never construct utilities by interpolation.
- Test text contrast and focus visibility in both themes. Respect reduced motion.
