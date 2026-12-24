import { preview } from "astro";
import axe from "axe-core";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempDisposableSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";

const audit = process.argv.includes("--lighthouse");
const directory = "playwright-report";
mkdirSync(directory, { recursive: true });

// Reuse the CLI's user-installed Linux libraries and fonts on minimal hosts.
const config = join(homedir(), ".playwright", "cli.config.json");
/** @type {Record<string, string>} */
const env = {};
if (existsSync(config)) {
  let options = /** @type {unknown} */ (
    JSON.parse(readFileSync(config, "utf8"))
  );
  for (const key of ["browser", "launchOptions", "env"]) {
    options =
      options && typeof options === "object"
        ? Reflect.get(options, key)
        : undefined;
  }
  if (options && typeof options === "object") {
    for (const key of ["LD_LIBRARY_PATH", "FONTCONFIG_FILE"]) {
      const value = /** @type {unknown} */ (Reflect.get(options, key));
      if (typeof value === "string") {
        env[key] = value;
      }
    }
  }
}

using profile = mkdtempDisposableSync(join(tmpdir(), "portfolio-browser-"));
await using cleanup = new AsyncDisposableStack();
const server = await preview({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
cleanup.defer(() => server.stop());
const baseURL = `http://127.0.0.1:${server.port}`;
await using context = await chromium.launchPersistentContext(profile.path, {
  baseURL,
  env: Object.keys(env).length ? { HOME: homedir(), ...env } : undefined,
  args: audit ? ["--remote-debugging-port=0"] : [],
});

const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push([page.url(), error.message]));

async function checkPage() {
  await page.locator("h1").waitFor();
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations === 1)
        .map((a) => a.finished),
    );
  });
  await page.evaluate(axe.source);
  const violations = await page.evaluate(async () => {
    const result = await axe.run(document, {
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
      },
    });
    return result.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map((node) => node.target),
    }));
  });
  assert.deepEqual(
    violations,
    [],
    `Accessibility: ${page.url()} ${JSON.stringify(violations)}`,
  );
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    page.viewportSize()?.width,
    page.url(),
  );
}

/** @param {string} path */
async function visit(path) {
  const response = await page.goto(path);
  assert.equal(response?.status(), 200, path);
  await checkPage();
}

/** @param {number} width */
async function checkViewport(width) {
  await page.setViewportSize({ width, height: 900 });
  await visit("/");
  await page.screenshot({ path: join(directory, `home-${width}.png`) });
  if (width === 390) {
    const toggle = page.getByRole("button", { name: "Ouvrir le menu" });
    await toggle.click();
    await page.locator("#mobile-menu").waitFor();
    await page.keyboard.press("Escape");
    await toggle.waitFor();
    assert.equal(
      await toggle.evaluate((el) => el === document.activeElement),
      true,
    );
  }
  await visit("/blog");
  await page.locator("article a").first().click();
  await page.waitForURL(/\/blog\/[^/]+$/u);
  await checkPage();
  await visit("/contact");
}

/**
 * @typedef {{
 *   "@type": string;
 *   "@id": string;
 *   inLanguage?: string;
 *   timeRequired?: string;
 *   image?: { width: number; height: number; url: string }[];
 *   mainEntityOfPage?: { "@id": string; mainEntity: { "@id": string } };
 * }} GraphNode
 */
const files = readdirSync("dist", { recursive: true, encoding: "utf8" }).map(
  (file) => file.replaceAll("\\", "/"),
);
const paths = files
  .filter((file) => file.endsWith(".html"))
  .map((file) => (file === "index.html" ? "/" : "/" + file.slice(0, -5)));
const titles = new Set();
const descriptions = new Set();
const { locations, articles } = await page.evaluate(
  ({ sitemap, feed }) => {
    const parser = new DOMParser();
    const xml = parser.parseFromString(sitemap, "application/xml");
    const rss = parser.parseFromString(feed, "application/xml");
    return {
      locations: Array.from(
        xml.querySelectorAll("loc"),
        (loc) => loc.textContent,
      ),
      articles: Array.from(rss.querySelectorAll("item"), (item) => ({
        url: item.querySelector("link")?.textContent,
        lang: item
          .getElementsByTagNameNS(
            "http://purl.org/dc/elements/1.1/",
            "language",
          )
          .item(0)?.textContent,
      })),
    };
  },
  {
    sitemap: readFileSync("dist/sitemap-0.xml", "utf8"),
    feed: readFileSync("dist/rss.xml", "utf8"),
  },
);
assert.deepEqual(
  new Set(locations.map((url) => new URL(url).pathname)),
  new Set(paths.filter((path) => path !== "/404")),
);
assert.equal(
  articles.length,
  files.filter((file) => file.endsWith("/index.md")).length,
);

/** @param {string} path */
async function checkMetadata(path) {
  await page.goto(path);
  const lang = await page.locator("html").getAttribute("lang");
  assert.ok(lang === "fr" || lang === "en", path);
  const title = await page.title();
  const description = await page
    .locator('meta[name="description"]')
    .getAttribute("content");
  assert.ok(title.trim() && !titles.has(title), path);
  assert.ok(description?.trim() && !descriptions.has(description), path);
  titles.add(title);
  descriptions.add(description);
  assert.equal(
    await page.locator('meta[property="og:locale"]').getAttribute("content"),
    lang === "en" ? "en_US" : "fr_FR",
    path,
  );
  assert.equal(
    await page.locator('link[rel="canonical"]').count(),
    path === "/404" ? 0 : 1,
  );
  assert.equal(await page.locator('meta[name="author"]').count(), 1);
  assert.equal(
    await page
      .locator('header [itemprop], footer [property="telephone"]')
      .count(),
    0,
    path,
  );
  const robots = await page
    .locator('meta[name="robots"]')
    .getAttribute("content");
  assert.equal(robots?.includes("noindex"), path === "/404", path);
  if (path !== "/404") {
    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    assert.ok(canonical);
    assert.equal(
      new URL(canonical).href,
      locations.find((url) => new URL(url).pathname === path),
    );
    assert.equal(
      await page.locator('meta[property="og:url"]').getAttribute("content"),
      canonical,
    );
  }
  const card = await page.evaluate(async () => {
    const head = document.head;
    /** @param {string} property */
    function meta(property) {
      return (
        head
          .querySelector(`meta[property="${property}"]`)
          ?.getAttribute("content") ?? ""
      );
    }
    const image = new Image();
    image.src = new URL(meta("og:image")).pathname;
    await image.decode();
    return {
      actual: [image.naturalWidth, image.naturalHeight],
      declared: [
        Number(meta("og:image:width")),
        Number(meta("og:image:height")),
      ],
    };
  });
  assert.deepEqual(card.actual, card.declared, path);
  await checkStructuredData(path, lang);
}

/**
 * @param {string} path
 * @param {string} lang
 */
async function checkStructuredData(path, lang) {
  const scripts = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  const nodes = scripts.flatMap((raw) => {
    const data = /** @type {GraphNode & { "@graph"?: GraphNode[] }} */ (
      JSON.parse(raw)
    );
    return data["@graph"] ?? [data];
  });
  assert.equal(
    nodes.filter((node) => node["@type"] === "ProfilePage").length,
    path === "/" ? 1 : 0,
    path,
  );
  if (path === "/404") {
    assert.equal(nodes.length, 0);
  }
  if (files.includes(path.slice(1) + "/index.md")) {
    const post = nodes.find((node) => node["@type"] === "BlogPosting");
    assert.ok(post?.mainEntityOfPage);
    assert.notEqual(post["@id"], post.mainEntityOfPage["@id"]);
    assert.equal(post.mainEntityOfPage.mainEntity["@id"], post["@id"]);
    assert.equal(post.inLanguage, lang);
    const article = articles.find(
      (item) => item.url + "#article" === post["@id"],
    );
    assert.equal(article?.lang, lang, path);
    assert.equal(
      await page.locator("time[datetime^=PT]").getAttribute("datetime"),
      post.timeRequired,
    );
    const headings = await page
      .locator(".article-body h2")
      .evaluateAll((items) => items.map((item) => "#" + item.id));
    const anchors = await page
      .locator("article nav a")
      .evaluateAll((items) => items.map((item) => item.getAttribute("href")));
    assert.deepEqual(anchors, headings.length >= 3 ? headings : []);
    if (await page.locator("article picture").count()) {
      assert.ok(post.image);
      for (const ratio of [16 / 9, 4 / 3, 1]) {
        assert.ok(
          post.image.some(
            (image) =>
              Math.abs(image.width / ratio - image.height) <= 0.5 &&
              files.includes(new URL(image.url).pathname.slice(1)),
          ),
          path,
        );
      }
    }
  }
}

await paths.reduce(async (previous, path) => {
  await previous;
  await checkMetadata(path);
}, Promise.resolve());
await checkViewport(390);
await checkViewport(1440);
assert.deepEqual(errors, []);
console.log(
  "Chromium",
  context.browser()?.version(),
  "mobile and desktop passed",
);
await page.close();
if (audit) {
  const { default: lighthouse } = await import("lighthouse");
  const port = Number(
    readFileSync(join(profile.path, "DevToolsActivePort"), "utf8").split(
      "\n",
    )[0],
  );
  const result = await lighthouse(baseURL, {
    port,
    output: "html",
    logLevel: "error",
  });
  assert(result && !result.lhr.runtimeError, result?.lhr.runtimeError?.message);
  writeFileSync(join(directory, "lighthouse.html"), result.report);
  writeFileSync(join(directory, "lighthouse.json"), JSON.stringify(result.lhr));
  for (const category of Object.values(result.lhr.categories)) {
    console.log(category.title, category.score);
  }
}
