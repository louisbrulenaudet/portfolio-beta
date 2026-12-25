import { defineNodeConfig } from "@repo/vitest-config";
import { fileURLToPath } from "node:url";

export default defineNodeConfig({
  envDir: false,
  test: { isolate: true },
  resolve: {
    alias: {
      "cloudflare:workers": fileURLToPath(
        new URL("./tests/sandbox.ts", import.meta.url),
      ),
    },
  },
});
