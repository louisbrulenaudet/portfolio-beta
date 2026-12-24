import type { CollectionEntry } from "astro:content";
import { readFile } from "node:fs/promises";
import { config } from "@/config";
import { getBlogPaths, getArticleImageUrl, getBlogPostUrl } from "@/utils/blog";

export const getStaticPaths = getBlogPaths;

export async function GET({ props }: { props: CollectionEntry<"blog"> }) {
  if (!props.filePath) {
    throw new Error(`Missing Markdown source for ${props.id}`);
  }
  const source = await readFile(props.filePath, "utf8");
  const html = new URL(getBlogPostUrl(props.id), config.siteUrl).href;
  const metadata = `---\nsource_url:\n  html: ${html}\n  md: ${html}/index.md\n`;
  const image = getArticleImageUrl(props.data.bannerImage, config.siteUrl);
  const markdown = source.replace(
    /^---\r?\n([\s\S]*?)\r?\n---(?=\r?\n|$)/,
    (_, yaml: string) => {
      const header = image
        ? yaml.replace(
            /^bannerImage:.*$/m,
            `bannerImage: ${JSON.stringify(image)}`,
          )
        : yaml;
      return metadata + header + "\n---";
    },
  );
  return new Response(markdown, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
}
