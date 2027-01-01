import {
  File,
  FileBraces,
  FileCode,
  FileCog,
  FileSpreadsheet,
  FileText,
  FileType,
  type LucideIcon,
} from "lucide-react";

import { getFileExtension } from "@/lib/uploads";

const FILE_ICONS: Record<string, LucideIcon> = {
  ".pdf": FileText,
  ".txt": FileType,
  ".md": FileType,
  ".json": FileBraces,
  ".xml": FileCode,
  ".csv": FileSpreadsheet,
  ".yaml": FileCog,
  ".yml": FileCog,
  ".toml": FileCog,
  ".ini": FileCog,
};

// Falls back to a plain file icon for other extensions
export function getFileIcon(fileName: string): LucideIcon {
  const extension = getFileExtension(fileName);
  return Object.hasOwn(FILE_ICONS, extension) ? FILE_ICONS[extension] : File;
}
