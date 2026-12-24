---
front-app: minor
worker-api: minor
---

**Breaking:** Serve the Astro portfolio and limit the gateway to health and contact

Use `GET /api/v1/health` for version checks. The gateway no longer serves `GET /` or the demo echo route.

Set `FRONTEND_URL` to the public portfolio origin for the delivery checks. Contact requests require a matching allowed origin and Turnstile hostname. Messages accept up to 5,000 UTF-16 code units.

Any client can request a blog article with `Accept: text/markdown`. HTML wins ties. Negotiated responses bypass shared caches. Page aliases ending in `/`, `.html` or `/index.html` redirect permanently to the canonical URL.

Home and article links now use their visible text as accessible names. The article index in `llms.txt` starts with a Markdown heading.

The home page serves a smaller illustration on mobile screens and owns the author profile. Search metadata and share controls follow the article language. RSS items use `dc:creator` and summaries.

Blog cards and RSS items identify each article's language. Articles show reading time and link to sections when they have at least three main headings. Search metadata on listing pages references the full article by URL.
