import { getCollection } from "astro:content";

export async function getBlogPaths() {
  const posts = await getCollection("blog");
  return posts.map((post) => ({ params: { slug: post.id }, props: post }));
}

export async function getSortedBlogPosts() {
  const posts = await getCollection("blog");
  return posts.toSorted(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
}

export function getBlogPostUrl(postId: string): string {
  if (!postId.trim()) {
    throw new TypeError("Empty article ID");
  }
  return `/blog/${postId}`;
}

export function getTagUrl(tag: string): string {
  return `/blog/${slugifyTag(tag)}`;
}

export function slugifyTag(tag: string): string {
  const slug = tag
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\w\s-]+/g, "")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (!slug) {
    throw new Error(`slugifyTag: resulted in empty slug for tag "${tag}"`);
  }

  return slug;
}

export async function getBlogPageData() {
  const posts = await getSortedBlogPosts();
  const allTags = [
    ...new Set(posts.flatMap((post) => post.data.tags ?? [])),
  ].toSorted();
  return { posts, allTags };
}

export function getFullPostUrl(postId: string, siteUrl: string | URL): string {
  return new URL(getBlogPostUrl(postId), siteUrl).href;
}

export function getArticleImageUrl(
  bannerImage: { src: string } | null | undefined,
  baseUrl: URL | string,
): string | undefined {
  if (!bannerImage) {
    return undefined;
  }

  return new URL(bannerImage.src, baseUrl).href;
}
