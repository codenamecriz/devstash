import type { UploadItemType } from "@/lib/constants/item-types";

const MB = 1024 * 1024;
const MAX_FILE_NAME_LENGTH = 255;

interface UploadRule {
  maxSize: number;
  // Extension -> content type the file is stored and served with
  contentTypes: Record<string, string>;
  // Whether a content type reported by the browser fits this kind of upload
  acceptsReportedType: (contentType: string) => boolean;
}

// Reported for some allowed files, depending on the browser and the installed programs
const GENERIC_CONTENT_TYPES = ["application/octet-stream", "application/vnd.ms-excel"];

const IMAGE_CONTENT_TYPES = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

const FILE_CONTENT_TYPES = {
  ".pdf": "application/pdf",
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".json": "application/json",
  ".yaml": "application/yaml",
  ".yml": "application/yaml",
  ".xml": "application/xml",
  ".csv": "text/csv",
  ".toml": "application/toml",
  ".ini": "text/plain",
};

const ACCEPTED_FILE_TYPES = [
  ...Object.values(FILE_CONTENT_TYPES),
  "application/x-yaml",
  ...GENERIC_CONTENT_TYPES,
];

export const UPLOAD_RULES: Record<UploadItemType, UploadRule> = {
  image: {
    maxSize: 5 * MB,
    contentTypes: IMAGE_CONTENT_TYPES,
    acceptsReportedType: (type) => Object.values(IMAGE_CONTENT_TYPES).includes(type),
  },
  file: {
    maxSize: 10 * MB,
    contentTypes: FILE_CONTENT_TYPES,
    acceptsReportedType: (type) => type.startsWith("text/") || ACCEPTED_FILE_TYPES.includes(type),
  },
};

interface UploadCandidate {
  name: string;
  size: number;
  // Content type reported by the browser, empty when it doesn't know the extension
  type: string;
}

// "Notes.MD" -> ".md"; empty when there is no extension
export function getFileExtension(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot === -1 ? "" : fileName.slice(dot).toLowerCase();
}

// Undefined when the extension isn't allowed for this item type
export function getUploadContentType(type: UploadItemType, fileName: string): string | undefined {
  const { contentTypes } = UPLOAD_RULES[type];
  const extension = getFileExtension(fileName);
  return Object.hasOwn(contentTypes, extension) ? contentTypes[extension] : undefined;
}

// Returns a message for the user, or null when the file can be uploaded
export function getUploadError(type: UploadItemType, file: UploadCandidate): string | null {
  const { maxSize, contentTypes, acceptsReportedType } = UPLOAD_RULES[type];
  const reportedType = file.type.split(";")[0].trim().toLowerCase();

  if (
    !getUploadContentType(type, file.name) ||
    (reportedType && !acceptsReportedType(reportedType))
  ) {
    return `This file type isn't supported. Use ${Object.keys(contentTypes).join(", ")}`;
  }
  if (file.name.length > MAX_FILE_NAME_LENGTH) return "The file name is too long";
  if (file.size === 0) return "This file is empty";
  if (file.size > maxSize) {
    return `This file is too large. The limit is ${formatFileSize(maxSize)}`;
  }
  return null;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${formatNumber(bytes / 1024)} KB`;
  return `${formatNumber(bytes / MB)} MB`;
}

function formatNumber(value: number) {
  return Number(value.toFixed(1)).toString();
}

// Header value that keeps non-ASCII file names intact (RFC 6266)
export function getContentDisposition(
  disposition: "inline" | "attachment",
  fileName: string,
): string {
  const asciiName = fileName.replace(/[^\x20-\x7e]|["\\%]/g, "_");
  const encodedName = encodeURIComponent(fileName.toWellFormed()).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${disposition}; filename="${asciiName}"; filename*=UTF-8''${encodedName}`;
}
