import { expect, it, vi } from "vitest";
import worker from "../src/worker";

const article = "https://example.com/blog/post";

it.each([
  "text/markdown",
  "text/plain",
  "text/html;q=0.1, text/markdown;q=0.9",
])("serves Markdown for %s without identifying the client", async (accept) => {
  const fetch = vi
    .fn<Env["ASSETS"]["fetch"]>()
    .mockResolvedValueOnce(new Response("# Post"));
  const headers = { accept };
  const response = await worker.fetch(new Request(article, { headers }), {
    ASSETS: { fetch },
  });
  expect(fetch).toHaveBeenCalledWith(
    expect.objectContaining({ url: article + "/index.md" }),
  );
  expect(response.headers.get("Vary")).toBe("Accept");
  expect(response.headers.get("CDN-Cache-Control")).toBe("no-store");
  expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  expect(response.headers.get("Content-Type")).toContain("text/markdown");
  expect(await response.text()).toBe("# Post");
});

it.each([
  "text/html, text/markdown;q=0",
  "text/markdown;q=0.3, text/html;q=0.9",
  "text/markdown;q=0, text/plain",
  "text/markdown-extra",
  "text/html, text/markdown",
  "*/*",
])("serves HTML for %s", async (accept) => {
  const request = new Request(article, {
    headers: { accept },
  });
  const fetch = vi
    .fn<Env["ASSETS"]["fetch"]>()
    .mockResolvedValue(new Response("HTML"));
  await worker.fetch(request, { ASSETS: { fetch } });
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: request.url }),
  );
});

it("selects the same Markdown representation on HEAD and keeps conditional headers", async () => {
  const fetch = vi.fn<Env["ASSETS"]["fetch"]>().mockResolvedValue(
    new Response(null, {
      status: 304,
      headers: { ETag: '"md"', Vary: "Accept-Encoding" },
    }),
  );
  const response = await worker.fetch(
    new Request(article, {
      method: "HEAD",
      headers: {
        Accept: "Text/Markdown; q=1",

        "If-None-Match": '"md"',
      },
    }),
    { ASSETS: { fetch } },
  );
  expect(fetch).toHaveBeenCalledTimes(1);
  const target = fetch.mock.calls[0]?.[0];
  if (!(target instanceof Request)) {
    throw new TypeError("Expected a conditional request");
  }
  expect(target.url).toBe(article + "/index.md");
  expect(target.method).toBe("HEAD");
  expect(target.headers.get("If-None-Match")).toBe('"md"');
  expect(response.status).toBe(304);
  expect(response.headers.get("ETag")).toBe('"md"');
  expect(response.headers.get("Vary")).toBe("Accept-Encoding, Accept");
  expect(response.headers.get("Cache-Control")).toContain("max-age=86400");
  expect(response.body).toBeNull();
});

it("serves a direct export once without varying by bot", async () => {
  const request = new Request(article + "/index.md", {
    headers: { Accept: "text/markdown" },
  });
  const fetch = vi
    .fn<Env["ASSETS"]["fetch"]>()
    .mockResolvedValue(new Response("# Post"));
  const response = await worker.fetch(request, { ASSETS: { fetch } });
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: request.url }),
  );
  expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  expect(response.headers.get("Vary")).toBeNull();
});

it("keeps a failed precondition on a nested article with a dotted slug", async () => {
  const request = new Request(article + "/release-7.5", {
    headers: {
      Accept: "text/markdown",
      "If-Match": '"old"',
    },
  });
  const fetch = vi
    .fn<Env["ASSETS"]["fetch"]>()
    .mockResolvedValueOnce(new Response(null, { status: 412 }))
    .mockResolvedValue(new Response("HTML"));
  const response = await worker.fetch(request, { ASSETS: { fetch } });
  expect(response.status).toBe(412);
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: request.url + "/index.md" }),
  );
});

it("falls back to the original page when no export exists", async () => {
  const fetch = vi
    .fn<Env["ASSETS"]["fetch"]>()
    .mockResolvedValueOnce(new Response(null, { status: 404 }))
    .mockResolvedValueOnce(new Response("HTML"));
  const request = new Request(article, {
    headers: { Accept: "text/plain" },
  });
  const response = await worker.fetch(request, { ASSETS: { fetch } });
  expect(fetch).toHaveBeenLastCalledWith(request);
  expect(await response.text()).toBe("HTML");
});

it("discards reports without fetching assets", async () => {
  const fetch = vi.fn<Env["ASSETS"]["fetch"]>();
  const response = await worker.fetch(
    new Request("https://example.com/report", { method: "POST" }),
    { ASSETS: { fetch } },
  );
  expect(response.status).toBe(204);
  expect(fetch).not.toHaveBeenCalled();
});

it("normalizes the article slash before negotiating Markdown", async () => {
  const request = new Request(article + "/?source=test", {
    headers: { Accept: "text/markdown" },
  });
  const fetch = vi.fn<Env["ASSETS"]["fetch"]>().mockResolvedValue(
    new Response(null, {
      status: 301,
      headers: { Location: "/blog/post?source=test" },
    }),
  );
  const result = await worker.fetch(request, { ASSETS: { fetch } });
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: request.url }),
  );
  expect(result.status).toBe(301);
});
