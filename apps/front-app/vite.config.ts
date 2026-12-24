import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [cloudflare()],
  publicDir: "dist",
  envDir: process.env["SKIP_ENV_FILES"] ? false : ".",
  envPrefix: "PUBLIC_",
  build: { outDir: ".cloudflare/build" },
});
