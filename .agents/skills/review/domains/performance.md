---
id: performance
summary: Astro delivery, resource budgets and Worker request costs
---

# Performance

## Ground truth

Read [Astro](../../../../.codex/instructions/frontend/astro.md) and [the frontend guide](../../../../apps/front-app/AGENTS.md). Use official Astro, Cloudflare and web platform references when needed.

## Scope

Inspect affected pages, layouts, components, styles, scripts, content and Worker responses. Include the gateway and shared middleware.

## Probe

Use existing builds, test evidence and the run-app procedure. Report unavailable measurements explicitly. Never send real mail or deploy.

## Axes

- Measure page-specific resources and shared CSS separately. Identify the LCP candidate before assigning priority. Check responsive images, transfer sizes, layout shifts, font loading and third-party scripts.
- Compare cold and warm visits under the same conditions. Distinguish built bytes from transferred bytes and browser timings.
- Check static routing, conditional requests, Vary and cache lifetime for HTML, immutable assets and Markdown.
- **Worker request path**: no heavy work at module init; no module-level mutable per-request state; bodies streamed, never buffered unbounded; floating promises only through `c.executionCtx.waitUntil()`; subrequests carry `AbortSignal.timeout()` because `hono/timeout` does not cancel the handler; `limits.cpuMs` sized to the Worker; `placement` only for a Worker fronting a centralized backend.
- **Resource exhaustion**: build an input → resource table for each public route (body size, array length, pagination size, regex input, subrequest fan-out) and check a cap exists per item **and** in aggregate; work that outlives the client (`waitUntil`, un-aborted `fetch`) is bounded; no retry loop without backoff and a ceiling; one caller cannot exhaust a quota others share (rate-limit binding, per-caller caps). Keep "availability" (shared impact) separate from "slow" (one caller's latency).

## Critical when

A reproducible regression exceeds an agreed budget, or public requests cause unbounded work.

## Overlaps

Keep one owner per finding. SEO owns indexability, UI owns accessibility, performance owns resource costs and security owns trust boundaries.

## Accepted

Static rendering with selective Worker routing and native browser interactions.
