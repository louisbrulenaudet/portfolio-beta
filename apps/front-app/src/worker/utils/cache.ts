export function getCacheHeaders(pathname: string): Record<string, string> {
  if (pathname.endsWith(".md")) {
    return {
      "Cache-Control": "public, max-age=86400",
      "CDN-Cache-Control": "public, max-age=86400",
    };
  }
  return {
    "Cache-Control": "public, max-age=60, stale-while-revalidate=86400",
    "CDN-Cache-Control": "public, max-age=60, stale-while-revalidate=86400",
  };
}
