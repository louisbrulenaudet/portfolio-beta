---
name: run-app
description: Run the Astro portfolio and Hono gateway, check local routes and browser behavior, inspect traces or probe an operator-provided preview.
---

# Run and verify the portfolio

Use the repository's Node and pnpm versions. Reuse an existing installation when available. Run commands from the workspace root.

## Local loop

For static frontend checks, run `pnpm run browser:check` or `pnpm run lighthouse` (includes the browser checks). Both manage their own Astro preview and Chromium session. Inspect `apps/front-app/playwright-report/` for screenshots and audit results. Use the steps below for the gateway or interactive debugging.

1. Start `pnpm dev` as a background task unless the servers already run. Astro listens on port 5174 and the gateway on 8700. Stop only the tasks you started.
2. Run `node .github/actions/lib/smoke.mjs` to check the pages, 404, CORS and gateway health. Use `--traces` for the local gateway's request log.
3. Use the existing Playwright CLI and the isolated headless Chromium configuration. Run each command directly. A named session avoids interfering with other browser sessions.

```bash
pnpm browser -s=portfolio open http://localhost:5174
pnpm browser -s=portfolio snapshot
pnpm browser -s=portfolio resize 390 844
pnpm browser -s=portfolio goto http://localhost:5174/blog
pnpm browser -s=portfolio console error
pnpm browser -s=portfolio close
```

Check the contact form only with mocked delivery. Never submit to a live mailbox. Use `pnpm turbo run build --filter=front-app` followed by a background `pnpm --filter=front-app run preview` to test packaged routing, Markdown responses and headers. Read the actual preview URL from the task output.

## Browser setup

Check `pnpm browser --version` and open `about:blank` before installing anything. Playwright CLI merges the user configuration in `~/.playwright/cli.config.json` with the project configuration. A browser cache can survive many sessions. If the required Chromium revision is missing, use `pnpm browser install-browser chromium`. Missing Linux libraries require a separate fix. Avoid temporary PATH overrides and repeated installs.

## Without a dev server

Run `pnpm --filter=worker-api run routes` to list the HTTP routes. Use `pnpm --filter=worker-api exec hono request /api/v1/health --compact` for the gateway smoke with local bindings. The gateway root returns 404.

## Worker Preview

Agents never deploy. The user runs `pnpm preview:deploy` and pastes the printed URLs, or you read the Previews comment on the PR (`gh pr view <n> --comments`). Contract: `.codex/instructions/ops/previews.md`.

1. `node .github/actions/lib/smoke.mjs --url worker-api=<gateway Preview URL> --url front-app=<front Preview URL>`. With any `--url`, only the named apps are probed, each retried for ~25 s until it serves; `deploy-previews.sh` and CD run this same script. If Cloudflare Access protects the URL, the script sends `CF_ACCESS_CLIENT_ID` / `CF_ACCESS_CLIENT_SECRET` from the environment.
2. Run the same browser loop against the front Preview URL.
3. Logs and traces come from the `cloudflare-api` MCP server (read scopes only), filtered by the `X-Request-Id` the smoke printed. The Local Explorer and `pnpm exec wrangler tail` do not reach Previews.
