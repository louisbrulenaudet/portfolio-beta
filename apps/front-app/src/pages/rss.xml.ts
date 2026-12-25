import type { APIRoute } from "astro";
import rss from "@astrojs/rss";
import { config } from "@/config";
import { getBlogPostUrl, getSortedBlogPosts } from "@/utils/blog";

export const GET: APIRoute = async (context) => {
  const posts = await getSortedBlogPosts();
  const site = context.site ?? config.siteUrl;
  return rss({
    title: config.siteTitle,
    description: config.siteDescription,
    site,
    xmlns: { dc: "http://purl.org/dc/elements/1.1/" },
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      link: new URL(getBlogPostUrl(post.id), site).href,
      pubDate: post.data.pubDate,
      customData: `<dc:creator>${post.data.author.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</dc:creator><dc:language>${post.data.lang}</dc:language>`,
      categories: post.data.tags,
    })),
  });
};
