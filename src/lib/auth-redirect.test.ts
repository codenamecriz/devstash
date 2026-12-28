import { describe, expect, it } from "vitest";

import { DEFAULT_SIGN_IN_REDIRECT, getSafeCallbackUrl } from "@/lib/auth-redirect";

describe("getSafeCallbackUrl", () => {
  it.each(["/", "/items/snippets", "/profile?tab=1#top"])("keeps the relative path %s", (path) => {
    expect(getSafeCallbackUrl(path)).toBe(path);
  });

  it.each([
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "javascript:alert(1)",
    "dashboard",
    "",
    null,
    undefined,
    ["/items"],
  ])("falls back to the default for %j", (value) => {
    expect(getSafeCallbackUrl(value)).toBe(DEFAULT_SIGN_IN_REDIRECT);
  });
});
