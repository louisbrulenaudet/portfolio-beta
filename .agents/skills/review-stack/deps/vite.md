---
id: vite
summary: Vite configuration and production behavior
families: [frontend]
packages: [vite, vite-plus, @cloudflare/vite-plugin, @tailwindcss/vite]
paths: [vite.config.ts, apps/*/vite.config.ts, apps/front-app/astro.config.mjs]
---

# Vite

## Ground truth

Compare the installed versions and configuration with official Vite documentation and release notes.

## Scope

Inspect the files listed above and their direct consumers.

## Probe

Trace the production path through the package scripts and CI. Use local build evidence and identify assumptions that require runtime verification.

## Axes

Check Astro and standalone Vite plugin ownership, Worker entrypoints, dev ports and build outputs. Verify public variables participate in Turbo caching. Preserve the Astro build before Vite packaging and keep Worker secrets out of the frontend.

## Critical when

A supported configuration fails to build, leaks sensitive information or breaks a public route.

## Overlaps

Astro owns page generation. Vite owns packaging. Cloudflare owns routing and bindings. Sentry owns telemetry.

## Accepted

Keep static rendering and separate frontend and gateway deployments.
