---
id: seo
summary: Indexability, canonical URLs and article representations
---

# SEO

## Ground truth

Read [Astro](../../../../.codex/instructions/frontend/astro.md) and [the frontend guide](../../../../apps/front-app/AGENTS.md). Use official Astro, Cloudflare and web platform references when needed.

## Scope

Inspect affected pages, layouts, components, styles, scripts, content and Worker responses.

## Probe

Use existing builds, test evidence and the run-app procedure. Report unavailable measurements explicitly. Never send real mail or deploy.

## Axes

- Check unique titles, descriptions, extensionless canonicals and visible language against the generated HTML.
- Check links, robots directives, RSS, sitemap and real 404 statuses. Exclude preview origins and the error page from indexing.
- Parse each JSON-LD block and verify dates, language, image paths and author references against visible content.
- Compare direct and negotiated Markdown, source URLs and banner images. Check that exported files remain discoverable through llms.txt.

## Critical when

An intended public page is inaccessible or incorrectly canonicalized, a private URL is indexed, or a missing URL returns an indexable success.

## Overlaps

Keep one owner per finding. SEO owns indexability, UI owns accessibility, performance owns resource costs and security owns trust boundaries.

## Accepted

Static rendering with selective Worker routing and native browser interactions.
