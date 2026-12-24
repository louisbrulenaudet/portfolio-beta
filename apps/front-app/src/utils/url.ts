export function getCanonicalUrl(
  pathname: string,
  siteUrl: string | URL | undefined,
): URL {
  if (!siteUrl) {
    throw new TypeError("Missing canonical site URL");
  }
  // Astro's file build gives Astro.url the output filename.
  const path =
    pathname.replace(/(?:\/index)?\.html$/, "").replace(/\/$/, "") || "/";
  return new URL(path, siteUrl);
}

export function getCanonicalHref(url: URL): string {
  return url.pathname === "/" && !url.search && !url.hash
    ? url.origin
    : url.href;
}
