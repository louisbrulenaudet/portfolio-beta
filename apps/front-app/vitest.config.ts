import { defineNodeConfig, resolvePackageRoot } from "@repo/vitest-config";
import { availableParallelism } from "node:os";

const root = resolvePackageRoot(import.meta.dirname);

export default defineNodeConfig({
  root,
  test: {
    maxWorkers: Math.min(2, availableParallelism()),
    dir: root,
  },
});
