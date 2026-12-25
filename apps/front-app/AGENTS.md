# Astro portfolio

Use Astro 7 static pages, content collections and TypeScript scripts. Keep browser JavaScript limited to interactive elements. Use `astro:content` for posts and legal documents. Use `astro:assets` for local images. Keep the production URLs without trailing slashes.

- `src/pages` owns HTML, RSS, metadata and article Markdown. A post must produce both `/blog/<slug>` and `/blog/<slug>/index.md`.
- `src/worker` serves built assets with Cloudflare. It handles content negotiation and discards reports. Keep business endpoints in `worker-api`.
- `src/scripts/contact` validates the shared contract and sends JSON over HTTP. Only `PUBLIC_*` configuration belongs here.
- Use `pnpm turbo run check-types test build --filter=front-app`. Astro checks templates with TypeScript 6. The root toolchain and gateway use TypeScript 7.
- After a local test run, use `pnpm --filter=front-app exec vitest run --since-last-run` for edits to imported modules. Run the full suite if selection is empty or uncertain. Reserve `--last-failed` for retries. Keep the final CI gate.
- Oxfmt formats Astro files. Oxlint checks supported script regions. Keep template diagnostics in `astro check`.
- Use the Astro documentation MCP for version-specific questions. See [Astro's AI development guide](https://docs.astro.build/en/guides/build-with-ai/). Keep secrets and form submissions out of prompts.
