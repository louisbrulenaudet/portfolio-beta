import { acceptsMarkdown } from "./utils/accept";
import { getCacheHeaders } from "./utils/cache";
import { extractSlugFromBlogPath } from "./utils/path";
import { applySecurityHeaders } from "./utils/security-headers";

export default {
  async fetch(request: Request, env: { ASSETS: Pick<Env["ASSETS"], "fetch"> }) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (request.method === "POST" && pathname === "/report") {
      return new Response(null, { status: 204 });
    }
    const slug = extractSlugFromBlogPath(pathname);
    let markdown;
    if (
      slug &&
      (request.method === "GET" || request.method === "HEAD") &&
      acceptsMarkdown(request.headers.get("accept"))
    ) {
      url.pathname = `/blog/${slug}/index.md`;
      const candidate = await env.ASSETS.fetch(new Request(url, request));
      if (candidate.status !== 404) {
        markdown = candidate;
      } else {
        await candidate.body?.cancel();
      }
    }
    const response = markdown ?? (await env.ASSETS.fetch(request));
    const headers = new Headers(response.headers);
    const cacheable = response.ok || response.status === 304;
    if (cacheable && (markdown || pathname.endsWith(".md"))) {
      headers.set("Content-Type", "text/markdown; charset=utf-8");
    }
    applySecurityHeaders(headers, pathname);
    if (cacheable) {
      const cache = getCacheHeaders(markdown ? url.pathname : pathname);
      for (const [name, value] of Object.entries(cache)) {
        headers.set(name, value);
      }
    }
    if (slug) {
      headers.append("Vary", "Accept");
      // A shared cache may ignore Accept and serve Markdown's noindex to HTML clients.
      headers.set("CDN-Cache-Control", "no-store");
    }
    return new Response(request.method === "HEAD" ? null : response.body, {
      status: response.status,
      headers,
    });
  },
} satisfies ExportedHandler<Env>;
