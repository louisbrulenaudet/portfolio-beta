import type { CollectionEntry } from "astro:content";
import { getFullPostUrl } from "./blog";
import { formatPageTitle } from "./title";

interface BreadcrumbItem {
  name: string;
  url: string;
}

export function buildBreadcrumbList(
  items: BreadcrumbItem[],
): Record<string, unknown> {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildAuthorPersonRef(
  siteUrl: string,
  name: string,
): Record<string, string> {
  return {
    "@type": "Person",
    "@id": `${siteUrl}/#person`,
    url: siteUrl,
    name,
  };
}

export function buildBlogPostingItemList(
  siteUrl: string,
  posts: CollectionEntry<"blog">[],
  listName: string,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: listName,
    numberOfItems: posts.length,
    itemListElement: posts.map((post, index) => {
      const url = getFullPostUrl(post.id, siteUrl);
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "BlogPosting",
          "@id": `${url}#article`,
          headline: post.data.title,
          inLanguage: post.data.lang,
          url,
        },
      };
    }),
  };
}

export function buildBlogCollection(
  siteUrl: string,
  url: string,
  name: string,
  description: string,
  posts: CollectionEntry<"blog">[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: "fr",
    isPartOf: {
      "@type": "Blog",
      "@id": `${siteUrl}/blog#blog`,
      url: `${siteUrl}/blog`,
      name: formatPageTitle("Blog"),
      inLanguage: ["fr", "en"],
      isPartOf: { "@id": `${siteUrl}/#website` },
    },
    mainEntity: buildBlogPostingItemList(siteUrl, posts, name),
  };
}
