---
name: front-vitest
description: Test the Astro portfolio and its asset Worker in the frontend Node suite.
---

# Astro frontend tests

- Read the `tests/front-astro` and `quality/testing` rules before adding cases. Keep the Node suite independent of the Cloudflare Vite plugin.
- Use `pnpm --filter=front-app exec vitest run tests/worker.test.ts` for HTTP negotiation. Pass a typed `ASSETS.fetch` fake to the Worker. Assert status, representation and conditional headers.
- Use `pnpm turbo run check-types test build --filter=front-app` for the workspace. The type task includes Astro templates and the separate Worker project.
- Use the `run-app` skill for browser behavior and packaged routing. Keep provider tests in the gateway pool and simulate all email delivery.
