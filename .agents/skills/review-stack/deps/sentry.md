---
id: sentry
summary: Sentry configuration and production behavior
families: [observability]
packages: [@sentry/cloudflare, @sentry/hono, sentry]
paths: [packages/hono-middleware/src/**, apps/worker-api/**, .github/workflows/cd.yml]
---

# Sentry

## Ground truth

Compare the installed versions and configuration with official Sentry documentation and release notes.

## Scope

Inspect the files listed above and their direct consumers.

## Probe

Trace the production path through the package scripts and CI. Use local build evidence and identify assumptions that require runtime verification.

## Axes

Check gateway initialization, disabled environments, trace sampling and release naming. Verify sensitive data exclusions, exception deduplication, request ID correlation, uploaded source map paths and CI token scope. Verify against installed server SDK options.

## Critical when

A supported configuration fails to build, leaks sensitive information or breaks a public route.

## Overlaps

Astro owns page generation. Vite owns packaging. Cloudflare owns routing and bindings. Sentry owns telemetry.

## Accepted

Keep static rendering and separate frontend and gateway deployments.
