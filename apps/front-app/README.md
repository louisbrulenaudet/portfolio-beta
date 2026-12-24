# Portfolio

Run `pnpm dev` from the repository root. Astro serves http://localhost:5174 and sends contact requests to http://localhost:8700. The contact form loads Turnstile when the form becomes visible or receives focus.

## Configuration

Only public settings belong in this app. Development uses the Turnstile test widget. Pair it with a [Cloudflare test secret](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) in the gateway. See [worker-api](../worker-api/README.md) for email settings. A configured Resend account delivers real mail.

Set `PUBLIC_TURNSTILE_SITE_KEY` for production builds. `PUBLIC_API_URL` defaults to https://api.louisbrulenaudet.com. CD maps the existing repository variable `VITE_API_BASE_URL` to it. Configure the matching domains on the Cloudflare Workers and Turnstile widget before promotion.

## Build and verification

Run `pnpm turbo run build check-types test --filter=front-app`. [Astro](https://docs.astro.build/en/guides/content-collections/) generates pages in `dist`. The Cloudflare Vite plugin packages that directory and the asset Worker in `.cloudflare/output`. Direct `cf build` detects Astro and skips this packaging step.

`astro dev` serves the site without edge logic. Use `pnpm --filter=front-app run preview` after building to verify the packaged Worker for Markdown negotiation, security headers and the report endpoint. See [Cloudflare asset bindings](https://developers.cloudflare.com/workers/static-assets/binding/).

Blog articles default to HTML, including ties in `Accept` preferences. Send `Accept: text/markdown` on GET or HEAD, or use the direct export linked from `/llms.txt`. The Worker also accepts explicit `text/plain` for older clients. Keep negotiated URLs out of shared caches so Markdown's `noindex` cannot reach HTML readers. Direct Markdown exports remain cacheable.

The Astro build generates permanent redirects for trailing slashes and `.html` aliases. Use the clean URL for internal links. Set `lang: en` for English articles and policies. Give article banners a descriptive `bannerAlt` in the article language.

Publish each article once at `/blog/<slug>`. French is the default. The page, RSS item and structured data use the article language. Three or more second-level headings generate a linked table of contents. Reading time uses an estimate of 200 words per minute. Set `wordCount` when code or markup would distort the estimate.

Keep [Oxfmt](https://oxc.rs/docs/guide/usage/formatter/config-file-reference) as the formatter. Install the recommended Astro editor extension for template diagnostics. The repository configures the [Astro documentation MCP](https://docs.astro.build/en/guides/build-with-ai/) for Codex.
