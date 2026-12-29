import { describe, expect, it } from "vitest";

import { getEditorLanguage } from "@/lib/editor-language";

describe("getEditorLanguage", () => {
  it.each([
    ["bash", "shell"],
    ["TSX", "typescript"],
    [" C# ", "csharp"],
    ["yml", "yaml"],
  ])("maps %j to %j", (input, expected) => {
    expect(getEditorLanguage(input)).toBe(expected);
  });

  it("lowercases names Monaco already uses", () => {
    expect(getEditorLanguage("TypeScript")).toBe("typescript");
    expect(getEditorLanguage("dockerfile")).toBe("dockerfile");
  });

  it.each([null, undefined, "", "  "])("uses plain text for %j", (input) => {
    expect(getEditorLanguage(input)).toBe("plaintext");
  });

  it("does not match inherited object properties", () => {
    expect(getEditorLanguage("constructor")).toBe("constructor");
  });
});
