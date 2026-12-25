import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { defineCollection, type SchemaContext } from "astro:content";
import { documentSchema } from "@/data/document-schema";
import { BlogTag } from "@/enums/blog-tag";

const blog = defineCollection({
  loader: glob({ base: "./src/content/blog", pattern: "**/*.md" }),
  schema: ({ image }: SchemaContext) =>
    documentSchema.safeExtend({
      subtitle: z.string().min(1).max(500).optional(),
      author: z.string().min(1).max(50),
      tags: z.array(z.enum(BlogTag)).optional(),
      keywords: z.array(z.string().min(1).max(40)).optional(),
      bannerImage: image().optional(),
      bannerAlt: z.string().min(1).optional(),
      wordCount: z.number().int().positive().optional(),
    }),
});

const legal = defineCollection({
  loader: glob({ base: "./src/content/legal", pattern: "**/*.md" }),
  schema: documentSchema,
});

export const collections = { blog, legal };
