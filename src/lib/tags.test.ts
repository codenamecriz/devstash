import { describe, expect, it } from "vitest";

import { parseTags } from "@/lib/tags";

describe("parseTags", () => {
  it("splits on commas, trims and drops blanks and duplicates", () => {
    expect(parseTags(" react, , hooks ,react,custom hook,")).toEqual([
      "react",
      "hooks",
      "custom hook",
    ]);
  });

  it("returns no tags for blank input", () => {
    expect(parseTags("  ")).toEqual([]);
  });
});
