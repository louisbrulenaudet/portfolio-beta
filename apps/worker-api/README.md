# worker-api

Public HTTP gateway for the monorepo, built with Hono on Cloudflare Workers. `front-app` and external clients call it over HTTP; business Workers join later through service-binding RPC. It validates every input against the shared Zod schemas in `@repo/dtos-common/api`, applies CORS and security middleware, and returns typed JSON.

## Run it

```sh
pnpm turbo run dev --filter=worker-api   # cf dev (Vite) on http://localhost:8700
curl -s http://localhost:8700/api/v1/health
```

```json
{ "status": "ok", "version": "0.0.0" }
```

Run commands from the repository root, or with `pnpm -w` from this directory: raw package scripts bypass Turbo's dependency graph. Test, typegen, deploy, and Hono CLI commands are listed in [AGENTS.md](AGENTS.md).

Bindings, the Worker name and observability per mode live in [`cloudflare.config.ts`](cloudflare.config.ts); the dev port and build settings in [`vite.config.ts`](vite.config.ts). Sentry is off locally unless `SENTRY_DSN=<dsn>` is set in a gitignored `.env` here or in the dev server's environment; never use a `.dev.vars`.

## What ships today

- `GET /api/v1/health` returns the release semver in `version`; the `X-Worker-Version-Id` header carries the opaque Worker version id.
- `POST /api/v1/email/send` accepts the [contact request](#contact).
- Every response carries `X-Request-Id`. Use this identifier to correlate errors with the gateway logs.

Not wired yet: auth or session middleware, service bindings to `worker-*`, and rate limiting (a Workers Rate Limiting binding or WAF rules), which must land before any public write ships.

Agent and contributor detail: [AGENTS.md](AGENTS.md).

## Contact

`POST /api/v1/email/send` accepts `subject`, `email`, optional `message` (up to 5,000 UTF-16 code units) and `cf-turnstile-response`. The gateway validates the shared contract, verifies Turnstile, then sends an escaped HTML message through Resend. It uses the visitor address only for the reply and the message body. It stores no submission locally.

The Turnstile hostname must match the allowed frontend origin. Development also accepts `example.com` from the official test secret. Check the zone rate limit on `POST /api/v1/email/send` before enabling delivery.

Configure four Worker secrets in each active environment. Use the gitignored local `.env` for development.

- `CLOUDFLARE_TURNSTILE_SECRET_KEY` matches the widget.
- `RESEND_API_KEY` grants email delivery.
- `CONTACT_EMAIL_FROM` uses a verified sender.
- `CONTACT_EMAIL_RECIPIENT` selects the destination mailbox.

The production CORS origin is `https://louisbrulenaudet.com`. Test with `pnpm --filter=worker-api exec vitest run tests/routes/email.test.ts`. Tests mock both providers.

Before enabling branch previews, set `PREVIEW.corsOrigins` in `cloudflare.config.ts` to the approved frontend origins or the account-specific pattern `https://*-front-app-production.<account-subdomain>.workers.dev`. Configure separate preview secrets. An empty preview allowlist closes the gateway.
