---
paths:
  - "apps/front-*/vite.config.ts"
  - "apps/front-*/astro.config.mjs"
---

# Astro and Vite

- Use Astro integrations for content, sitemap and Tailwind. Keep Cloudflare packaging in the standalone Vite config. Cloudflare CLI auto-detection runs only the Astro stage here.
- Build the site once. Use its output as the public directory for the Worker build. Keep the two output directories separate.
- Give both builds the same public API origin for the contact form and its CSP. Respect `SKIP_ENV_FILES` and include public build inputs in Turbo's cache key.
- Verify extensionless canonicals, Markdown negotiation and the custom 404 with `vite preview` after packaging.
