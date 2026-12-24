import { expect, it } from "vitest";
import { documentSchema } from "../src/data/document-schema";

const document = { title: "Test", description: "Test", pubDate: "2026-03-10" };

it("rejects a modification before publication", () => {
  const result = documentSchema.safeParse({
    ...document,
    updatedDate: "2026-03-09",
  });
  expect(result.error?.issues[0]?.path).toEqual(["updatedDate"]);
});

it.each([undefined, "2026-03-10", "2026-03-11"])(
  "accepts an optional or chronological update %s",
  (updatedDate) => {
    expect(documentSchema.safeParse({ ...document, updatedDate }).success).toBe(
      true,
    );
  },
);
