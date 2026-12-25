import type { APIRoute } from "astro";
import { config } from "@/config";
import { getBlogPostUrl, getSortedBlogPosts } from "@/utils/blog";

const getLlmsTxt = async (): Promise<string> => {
  const posts = await getSortedBlogPosts();

  const articlesSection =
    posts.length > 0
      ? `\n## Articles\n\n${posts
          .map((post) => {
            const url = new URL(getBlogPostUrl(post.id), config.siteUrl).href;
            return `- [${post.data.title}](${url}) ([Markdown](${url}/index.md)) - ${post.data.description}`;
          })
          .join("\n")}\n`
      : "";

  return `\
# ${config.siteTitle}

> This website serves as the professional portfolio of ${config.authorName}, a tax developer with a Master's degree in corporate taxation from Université Dauphine-PSL. His expertise lies in designing programming interfaces dedicated to Machine Learning, applying computer science to taxation, developing lexical embeddings for legal practice, and advancing generative artificial intelligence.

## Overview

Specialized in the design of programming interfaces oriented towards interaction with large language models applied to the legal domain, to the management of sensitive data, and to the training of lexical embedding models specifically for law.

Administrator of the HF for Legal community on Hugging Face and producer of synthetic databases for French law, I currently hold the position of Legal Product and AI Engineer with the startup Haiku. My main missions include evaluating the end-to-end performance of interactions with the various tools developed by the AI team, building specialized agents for highly technical tasks, and ensuring the quality of the data used and processes, as well as collecting and structuring data in Europe, with a view to integrating it into a knowledge base for technical documentation.

I hold a Master 2 in corporate taxation (course 221) from Université Dauphine-PSL.${articlesSection}`;
};

export const GET: APIRoute = async () => {
  return new Response(await getLlmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
