import { expect, it } from "vitest";
import { serializeJsonLd } from "../src/utils/serialize-json-ld";

it("keeps article text inside a single JSON-LD script", () => {
  const article = { headline: "</script><p>A & B</p>" };
  const encoded = serializeJsonLd(article);
  expect(encoded).not.toContain("<");
  expect(JSON.parse(encoded)).toEqual(article);
});
