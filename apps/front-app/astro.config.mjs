import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { readdir, writeFile } from "node:fs/promises";
import { config } from "./src/config.ts";

export default defineConfig({
  site: config.siteUrl,
  trailingSlash: "never",
  prefetch: true,
  image: { responsiveStyles: true },
  integrations: [
    {
      name: "canonical-redirects",
      hooks: {
        "astro:build:done": async ({ dir }) => {
          const files = await readdir(dir, { recursive: true });
          const rules = ["/index.html / 301"];
          for (const file of files.toSorted()) {
            if (
              !file.endsWith(".html") ||
              file === "index.html" ||
              file === "404.html"
            ) {
              continue;
            }
            const path = "/" + file.slice(0, -5).replaceAll("\\", "/");
            rules.push(
              `${path}.html ${path} 301`,
              `${path}/ ${path} 301`,
              `${path}/index.html ${path} 301`,
            );
          }
          await writeFile(new URL("_redirects", dir), rules.join("\n") + "\n");
        },
      },
    },
    sitemap({
      filter: (page) => new URL(page).pathname !== "/404",
    }),
  ],
  build: { format: "file", assets: "assets" },
  vite: {
    plugins: [tailwindcss()],
    envDir: process.env.SKIP_ENV_FILES ? false : ".",
  },
});
