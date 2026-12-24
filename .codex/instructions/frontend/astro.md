---
paths:
  - "apps/front-*/src/**/*.astro"
  - "apps/front-*/src/content/**"
  - "apps/front-*/src/content.config.ts"
  - "apps/front-*/src/pages/**"
  - "apps/front-*/src/worker/**"
---

# Astro

- Generate static routes from validated collections. Keep data loading in pages and layouts. Pass typed props to components.
- Use native HTML and Astro scripts for interactions. Preserve keyboard navigation and a usable fallback when external services fail.
- Reuse the collection's dates and image metadata. Use `astro:assets` for responsive images and `public/` for unchanged files.
- Keep article HTML, Markdown, canonical URLs, sitemap and `llms.txt` consistent. Select representations by `Accept` for GET and HEAD and preserve conditional headers. Test the packaged Worker separately from Astro dev.
- Verify with the frontend commands in [AGENTS.md](../../../apps/front-app/AGENTS.md).
