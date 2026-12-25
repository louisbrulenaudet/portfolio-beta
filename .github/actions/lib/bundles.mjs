import { globSync, readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

for (const [app, pattern, budget] of [
  ["front-app", "assets/**/*.js", 12_000],
  ["front-app", "assets/**/*.css", 10_000],
  ["front-app", "bundle/**/*.js", 4_000],
  ["worker-api", "bundle/**/*.js", 85_000],
]) {
  const dir = `apps/${app}/.cloudflare/output/v1/workers/default`;
  const files = globSync(`${dir}/${pattern}`);
  if (!files.length) {
    throw new Error(`No build output for ${app} ${pattern}`);
  }
  const bytes = files.reduce(
    (total, file) => total + gzipSync(readFileSync(file)).length,
    0,
  );
  console.log(`${app} ${pattern}: ${bytes} / ${budget} gzip bytes`);
  if (bytes > budget) {
    process.exitCode = 1;
  }
}
