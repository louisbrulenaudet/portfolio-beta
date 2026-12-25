---
paths:
  - "**/*.{astro,ts,tsx,js,mjs,cjs,css,html,sql,sh}"
  - "**/*.{json,jsonc,toml,yaml,yml,rules}"
---

# Comments

- Default to none. Rename or simplify first. Explain only non-obvious constraints, rejected alternatives or API requirements. Put explanations over two lines, multi-line rationale and AI guidance in scoped rules.
- In touched code remove restatements, banners, wrapper docs, stale TODOs, commented code, default settings and unused ignores or vocabulary. Avoid file essays. Keep Turbo descriptions to one clause and `knip.jsonc` comment-free. See [lint config](lint-config.md).
- Preserve licenses, generated headers, public API and typing JSDoc, machine directives with required reasons and version markers on pinned actions.
- Keep short reasons for deliberate omissions, load-bearing defaults, asymmetric branches and external quirks when removal risks regression. Keep measured limits and their triggers per [simplicity](simplicity.md).
