---
paths:
  - "apps/front-*/tests/**/*.ts"
  - "apps/front-*/vitest.config.ts"
---

# Astro tests

- Use the shared Node Vitest config. Model asset requests with a typed fetch mock. Use the packaged Worker for checks that depend on Cloudflare routing.
- Keep Worker globals in the Worker TypeScript project. Mixing the generated declarations into Astro changes browser DOM types.
- Mock Turnstile and email delivery. Keep integration tests for the HTTP contact contract in the gateway's Workers pool.
