export function extractSlugFromBlogPath(pathname: string): string | null {
  if (
    !pathname.startsWith("/blog/") ||
    pathname.endsWith("/") ||
    /\.(?:md|html)$/i.test(pathname)
  ) {
    return null;
  }
  return pathname.slice(6);
}
