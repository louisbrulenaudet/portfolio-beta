export function acceptsMarkdown(acceptHeader: string | null): boolean {
  const weights = new Map<string, number>();
  for (const range of acceptHeader?.toLowerCase().split(",") ?? []) {
    const [type, ...params] = range.trim().split(/\s*;\s*/);
    if (!type) {
      continue;
    }
    const q = params.find((param) => param.startsWith("q="))?.slice(2);
    const weight = q === undefined ? 1 : Number(q);
    weights.set(type, weight >= 0 && weight <= 1 ? weight : 0);
  }
  // Keep the text/plain alias for older clients unless Markdown is explicitly excluded.
  const markdown =
    weights.get("text/markdown") ?? weights.get("text/plain") ?? 0;
  const html =
    weights.get("text/html") ??
    weights.get("text/*") ??
    weights.get("*/*") ??
    0;
  return markdown > html;
}
