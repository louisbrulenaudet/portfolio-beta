---
paths:
  - ".codex/config.toml"
  - "pnpm-workspace.yaml"
---

# Worktrees

- Run `pnpm install --frozen-lockfile --prefer-offline` in each worktree before Turbo. Never symlink node_modules across checkouts. A workspace install would write into the main checkout.
- Include every required tooling directory when using sparse checkout. Cone mode always includes top-level files.
- Keep caches and credentials isolated. Never copy env files or secrets into a new worktree. Follow [guardrails](guardrails.md).
