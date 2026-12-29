import { describe, expect, it } from "vitest";

import {
  formatFileSize,
  getContentDisposition,
  getUploadContentType,
  getUploadError,
} from "@/lib/uploads";

const MB = 1024 * 1024;

describe("getUploadError", () => {
  it.each([
    ["image", "Photo.PNG", "image/png"],
    ["image", "logo.svg", "image/svg+xml"],
    ["file", "notes.md", ""],
    ["file", "config.toml", "application/octet-stream"],
    ["file", "data.csv", "application/vnd.ms-excel"],
    ["file", "data.csv", "text/csv; charset=utf-8"],
    ["file", "config.yml", "application/x-yaml"],
  ] as const)("accepts as %s: %s (%s)", (type, name, reported) => {
    expect(getUploadError(type, { name, size: 1, type: reported })).toBeNull();
  });

  it.each([
    ["image", "page.html", "text/html"],
    ["image", "photo.png", "text/html"],
    ["image", "notes.md", "text/markdown"],
    ["file", "photo.png", "image/png"],
    ["file", "report.pdf.exe", ""],
    ["file", "report.pdf", "image/png"],
    ["file", "Makefile", ""],
    ["file", "x.constructor", ""],
  ] as const)("rejects as %s: %s (%s)", (type, name, reported) => {
    expect(getUploadError(type, { name, size: 1, type: reported })).toContain("isn't supported");
  });

  it.each([
    ["image", "a.png", 5 * MB, "5 MB"],
    ["file", "a.pdf", 10 * MB, "10 MB"],
  ] as const)("limits the size of an %s", (type, name, limit, label) => {
    expect(getUploadError(type, { name, size: limit, type: "" })).toBeNull();
    expect(getUploadError(type, { name, size: limit + 1, type: "" })).toContain(label);
  });

  it("rejects empty files and overlong names", () => {
    expect(getUploadError("file", { name: "a.txt", size: 0, type: "" })).toContain("empty");
    expect(
      getUploadError("file", { name: `${"a".repeat(255)}.txt`, size: 1, type: "" }),
    ).toContain("too long");
  });
});

it("getUploadContentType goes by the extension of the item type", () => {
  expect(getUploadContentType("image", "a.JPG")).toBe("image/jpeg");
  expect(getUploadContentType("file", "a.ini")).toBe("text/plain");
  expect(getUploadContentType("file", "a.jpg")).toBeUndefined();
});

it.each([
  [512, "512 B"],
  [1536, "1.5 KB"],
  [5 * MB, "5 MB"],
])("formatFileSize(%i)", (bytes, label) => {
  expect(formatFileSize(bytes)).toBe(label);
});

it("getContentDisposition escapes quotes and line breaks and keeps other characters", () => {
  expect(getContentDisposition("attachment", 'é "a"\r\n(1).txt')).toBe(
    "attachment; filename=\"_ _a___(1).txt\"; filename*=UTF-8''%C3%A9%20%22a%22%0D%0A%281%29.txt",
  );
});
