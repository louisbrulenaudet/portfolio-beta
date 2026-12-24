import { z } from "astro/zod";

export const documentSchema = z
  .object({
    title: z.string().min(1).max(200),
    description: z.string().min(1).max(300),
    lang: z.enum(["fr", "en"]).default("fr"),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
  })
  .refine(
    ({ pubDate, updatedDate }) => !updatedDate || updatedDate >= pubDate,
    {
      path: ["updatedDate"],
      error: "Modification date must be on or after publication",
    },
  );
