import { expect, it } from "vitest";
import { getCanonicalHref, getCanonicalUrl } from "../src/utils/url";

it.each([
  ["/index.html", ""],
  ["/contact.html", "/contact"],
  ["/blog/post/", "/blog/post"],
])("uses the public canonical for %s", (path, suffix) => {
  const site = "https://example.com";
  expect(getCanonicalHref(getCanonicalUrl(path, site))).toBe(site + suffix);
});
