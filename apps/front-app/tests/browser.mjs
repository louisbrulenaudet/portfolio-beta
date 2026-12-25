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
// Never contact Turnstile or deliver mail from the browser checks.
await page.route("https://challenges.cloudflare.com/**", (route) =>
  route.fulfill({
    contentType: "application/javascript",
    body: `
      const token = document.createElement("input");
      token.type = "hidden";
      token.name = "cf-turnstile-response";
      token.value = "test";
      document.querySelector("form").append(token);
      window.turnstile = { reset: () => window.onTurnstileSuccess() };
      window.onTurnstileSuccess();
    `,
  }),
);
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
  await checkHero(width);
  await checkReading();
  await checkCorrespondence();
}

/** @param {number} width */
async function checkHero(width) {
  await checkPool(width);
  if (width === 390) {
    await checkMobileMenu();
  }
  await checkFloats(width);
  await page.getByRole("link", { name: "Découvrir mes projets" }).click();
  await page.waitForURL("**/#projets");
  await checkProjects();
}

async function settleLayout() {
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            requestAnimationFrame(resolve);
          });
        });
      }),
  );
}

/** @param {number} width */
async function checkPool(width) {
  const laptop = page.getByRole("button", { name: "MacBook Pro noir" });
  const box = await laptop.boundingBox();
  assert.ok(box);
  await page.waitForFunction((top) => {
    const rect = document.querySelector("[data-mesh]")?.getBoundingClientRect();
    return rect && Math.abs(rect.top - top) > 0.1;
  }, box.y);
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await settleLayout();
  if (width === 390) {
    await page.setViewportSize({ width, height: 950 });
    await laptop.press("Shift+ArrowRight");
    await page.waitForFunction(
      (x) =>
        (document.querySelector("[data-mesh]")?.getBoundingClientRect().left ??
          0) >
        x + 40,
      box.x,
    );
    await page.setViewportSize({ width, height: 930 });
    await settleLayout();
    const moved = await laptop.boundingBox();
    assert.ok(moved && moved.x > box.x + 40, "Resizing reset the laptop");
    await laptop.press("Escape");
    await page.setViewportSize({ width, height: 900 });
  }
  assert.deepEqual(
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((entry) => new URL(entry.name).pathname.endsWith(".bin"))
        .map((entry) => entry.name),
    ),
    [],
    "Passive waves should not download 3D meshes",
  );
}

async function checkMobileMenu() {
  const toggle = page.getByRole("button", { name: "Ouvrir le menu" });
  await toggle.click();
  await page.locator("#mobile-menu").waitFor();
  const menu = page.locator("#mobile-menu");
  const contact = menu.getByRole("link", { name: "Contact" });
  await contact.focus();
  await page.keyboard.press("Tab");
  assert.equal(
    await menu.evaluate((el) => el.contains(document.activeElement)),
    true,
  );
  await page.keyboard.press("Escape");
  await toggle.waitFor();
  assert.equal(
    await toggle.evaluate((el) => el === document.activeElement),
    true,
  );
}

/** @param {number} width */
async function checkFloats(width) {
  const logos = [
    "GitHub",
    "Hugging Face",
    "Qonto",
    "Python",
    "TypeScript",
    "Terminal de macOS",
  ];
  await Promise.all(
    logos.map(async (logo) => {
      const item = page.getByRole("button", { name: `Bouée ${logo}` });
      assert.ok(await item.isEnabled());
      assert.ok(
        await item.evaluate((el) => {
          const rect = el.getBoundingClientRect();
          return (
            document
              .elementFromPoint(
                rect.x + rect.width / 2,
                rect.y + rect.height / 2,
              )
              ?.closest("button") === el
          );
        }),
        `Cannot grab ${logo} at ${width}px`,
      );
    }),
  );
  const laptop = page.getByRole("button", { name: "MacBook Pro noir" });
  const pause = page.getByRole("checkbox", { name: "Suspendre les vagues" });
  await pause.check();
  await settleLayout();
  const before = await waterPose();
  await laptop.press("ArrowRight");
  await settleLayout();
  const after = await waterPose();
  assert.equal(after.time, before.time, "Pause must freeze the wave clock");
  assert.equal(after.y, before.y, "Pause must stop the laptop bobbing");
  assert.ok(after.x > before.x + 15, "Paused waterline must follow the laptop");
  await laptop.press("Escape");
  await settleLayout();
  assert.ok(
    Math.abs(
      (await waterPose()).x -
        (await laptop.evaluate((el) =>
          el instanceof HTMLElement ? el.offsetLeft : NaN,
        )),
    ) < 1,
  );
  await checkGithubCutout();
  // Measure the home pose before the earlier hover wave can tilt the laptop.
  const origin = await laptop.boundingBox();
  assert.ok(origin);
  await pause.uncheck();
  await laptop.press("ArrowRight");
  await page.waitForFunction(
    (left) =>
      (document.querySelector("[data-mesh]")?.getBoundingClientRect().left ??
        0) >
      left + 15,
    origin.x,
  );
  await laptop.press("Enter");
  await page.getByRole("button", { name: "Replacer les objets" }).click();
  await page.waitForFunction(
    (left) =>
      Math.abs(
        (document.querySelector("[data-mesh]")?.getBoundingClientRect().left ??
          0) - left,
      ) < 1,
    origin.x,
  );
  assert.equal(new URL(page.url()).hash, "");
}

async function waterPose() {
  return page.locator(".playground > canvas").evaluate((canvas) => {
    const gl =
      canvas instanceof HTMLCanvasElement && canvas.getContext("webgl2");
    if (!gl) {
      throw new Error("Missing water surface");
    }
    /** @type {unknown} */
    const program = gl.getParameter(gl.CURRENT_PROGRAM);
    if (!(program instanceof WebGLProgram)) {
      throw new Error("Missing water program");
    }
    /** @type {unknown} */
    const pool = gl.getUniform(program, gl.getUniformLocation(program, "pool"));
    /** @type {unknown} */
    const pose = gl.getUniform(
      program,
      gl.getUniformLocation(program, "floats[0]"),
    );
    if (!(pool instanceof Float32Array && pose instanceof Float32Array)) {
      throw new Error("Missing water pose");
    }
    return { time: pool[2], x: pose[0], y: pose[1] };
  });
}

async function checkGithubCutout() {
  const github = page.getByRole("button", { name: "Bouée GitHub" });
  await github.press("Enter");
  // During a turn the outer rim crosses the opening below the cat.
  await page.waitForFunction(() => {
    const canvas = document.querySelector(".github canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
      return false;
    }
    const ctx = canvas.getContext("2d");
    return (
      ctx &&
      ctx.getImageData(canvas.width * 0.55, canvas.height * 0.85, 1, 1)
        .data[3] > 200
    );
  });
  await github.press("Escape");
  await settleLayout();
  assert.equal(await github.locator("img").isVisible(), true);
  assert.equal(await github.locator("canvas").isVisible(), false);
  const pixels = await github.locator("canvas").evaluate((canvas) => {
    if (!(canvas instanceof HTMLCanvasElement)) {
      throw new Error("Missing GitHub canvas");
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Cannot read the GitHub canvas");
    }
    /** @param {number} x */
    const alpha = (x) =>
      ctx.getImageData(canvas.width * x, canvas.height * 0.85, 1, 1).data[3];
    return [alpha(0.55), alpha(0.72)];
  });
  assert.deepEqual(
    pixels,
    [0, 255],
    "GitHub must keep its opening and rim after rotation",
  );
}

async function checkProjects() {
  const projects = page.getByRole("region", { name: "Projets sélectionnés" });
  assert.deepEqual(
    await projects
      .locator('article a[href^="https://github.com/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute("href"))),
    [
      "https://github.com/louisbrulenaudet/docutron",
      "https://github.com/louisbrulenaudet/legalkit-pipeline",
      "https://github.com/louisbrulenaudet/ragoon",
    ],
  );
}

async function checkReading() {
  await visit("/blog");
  await page
    .getByRole("link", { name: "Juridique", exact: true })
    .first()
    .click();
  await page.waitForURL("**/blog/juridique");
  await checkPage();
  await page.locator("article a").first().click();
  await page.waitForURL(/\/blog\/[^/]+$/u);
  await checkPage();
  const paragraph = page.locator(".article-body p").first();
  await paragraph.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  });
  const marker = page.getByRole("button", { name: "Surligner" });
  await marker.click();
  const marked = () => page.evaluate(() => CSS.highlights.get("ink")?.size);
  assert.equal(await marked(), 1);
  await page
    .getByRole("button", { name: "Annuler le dernier surlignage" })
    .click();
  assert.equal(await marked(), 0);
}

async function checkCorrespondence() {
  await visit("/contact");
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        /** @param {string} value */
        writeText(value) {
          document.body.dataset.copied = value;
        },
      },
    });
  });
  await page.getByRole("button", { name: "Copier l’adresse" }).click();
  assert.equal(
    await page.locator("body").getAttribute("data-copied"),
    "contact@louisbrulenaudet.com",
  );
  if (await page.locator("form").count()) {
    await checkContact();
  } else {
    assert.ok(
      await page.locator('main a[href^="mailto:"]').first().isVisible(),
    );
  }
}

async function checkContact() {
  let requests = 0;
  await page.route("**/api/v1/email/send", (route) => {
    requests += 1;
    return route.fulfill({
      status: requests === 1 ? 500 : 200,
      json: { success: requests === 2 },
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  });
  const send = page.getByRole("button", { name: /Envoyer/u });
  await send.click();
  const subject = page.getByRole("combobox");
  assert.ok(await subject.evaluate((el) => el === document.activeElement));
  assert.equal(await page.locator('[aria-invalid="true"]').count(), 2);
  assert.equal(requests, 0);
  await subject.selectOption({ index: 1 });
  const email = page.getByLabel("Adresse e-mail");
  await email.fill("test@example.org");
  await send.click();
  await page.getByRole("alert").waitFor();
  assert.equal(await email.inputValue(), "test@example.org");
  await send.click();
  await page.locator("#contact-form-success").waitFor();
  assert.equal(await email.inputValue(), "");
  assert.equal(requests, 2);
  await page.unroute("**/api/v1/email/send");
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
await page.setViewportSize({ width: 320, height: 568 });
await visit("/");
const controls = await page
  .getByRole("button", { name: "Replacer les objets" })
  .boundingBox();
assert.ok(
  controls && controls.y + controls.height <= 568,
  "Reset is below the fold",
);
await page.setViewportSize({ width: 740, height: 320 });
await page.getByRole("button", { name: "Ouvrir le menu" }).click();
const landscapeLinks = page.getByRole("dialog").getByRole("link");
await landscapeLinks.last().waitFor();
assert.ok(
  await landscapeLinks.evaluateAll((links) =>
    links.every((link) => {
      const { height, bottom } = link.getBoundingClientRect();
      return height >= 44 && bottom <= window.innerHeight;
    }),
  ),
);
await page.keyboard.press("Escape");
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
