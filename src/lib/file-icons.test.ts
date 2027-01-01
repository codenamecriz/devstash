import { File, FileBraces, FileText } from "lucide-react";
import { expect, it } from "vitest";

import { getFileIcon } from "@/lib/file-icons";
import { UPLOAD_RULES } from "@/lib/uploads";

it.each([
  ["report.pdf", FileText],
  ["tsconfig.app.JSON", FileBraces],
  ["archive.zip", File],
  ["README", File],
])("picks the icon for %s by extension", (fileName, icon) => {
  expect(getFileIcon(fileName)).toBe(icon);
});

it("has an icon for every file type that can be uploaded", () => {
  for (const extension of Object.keys(UPLOAD_RULES.file.contentTypes)) {
    expect(getFileIcon(`a${extension}`), extension).not.toBe(File);
  }
});
