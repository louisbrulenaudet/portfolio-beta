---
id: astro
summary: Astro configuration and production behavior
families: [frontend]
packages: [astro, @astrojs/check, @astrojs/rss, @astrojs/sitemap]
paths: [apps/front-app/astro.config.mjs, apps/front-app/src/**]
---

# Astro

## Ground truth

Compare the installed versions and configuration with official Astro documentation and release notes.

## Scope

Inspect the files listed above and their direct consumers.

## Probe

Trace the production path through the package scripts and CI. Use local build evidence and identify assumptions that require runtime verification.

## Axes

Check schema inference, Markdown rendering, image variants, public asset references, CSS reuse, prefetch intent and extensionless URLs. Compare article HTML and Markdown against the same collection entry.

## Critical when

A supported configuration fails to build, leaks sensitive information or breaks a public route.

## Overlaps

Astro owns page generation. Vite owns packaging. Cloudflare owns routing and bindings. Sentry owns telemetry.

## Accepted

Keep static rendering and separate frontend and gateway deployments.
