import {
  Code,
  File,
  Image,
  Link,
  Sparkles,
  StickyNote,
  Terminal,
  type LucideIcon,
} from "lucide-react";

export const ITEM_TYPE_ICONS: Record<string, LucideIcon> = {
  Code,
  Sparkles,
  Terminal,
  StickyNote,
  File,
  Image,
  Link,
};

// Display order for the system types (names as stored in the database)
export const SYSTEM_ITEM_TYPE_ORDER = [
  "snippet",
  "prompt",
  "command",
  "note",
  "file",
  "image",
  "link",
];

// System types that require a Pro plan (names as stored in the database)
export const PRO_ITEM_TYPES = ["file", "image"];

// System types whose content, language or URL can be edited in the item drawer
export const CONTENT_ITEM_TYPES = ["snippet", "prompt", "command", "note"];
export const LANGUAGE_ITEM_TYPES = ["snippet", "command"];
export const URL_ITEM_TYPES = ["link"];

// System type names are singular in the database ("snippet"); slugs are plural ("snippets")
export function getItemTypeSlug(typeName: string): string {
  return `${typeName.toLowerCase()}s`;
}

// "snippets" -> "snippet"; undefined when the slug isn't a system type
export function getItemTypeName(slug: string): string | undefined {
  return SYSTEM_ITEM_TYPE_ORDER.find((name) => getItemTypeSlug(name) === slug);
}

// "snippet" -> "Snippets"
export function getItemTypeLabel(typeName: string): string {
  const slug = getItemTypeSlug(typeName);
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

// Keyed by type slug; classes map to the --color-<type> tokens in globals.css
export const ITEM_TYPE_TEXT_COLORS: Record<string, string> = {
  snippets: "text-snippet",
  prompts: "text-prompt",
  commands: "text-command",
  notes: "text-note",
  files: "text-file",
  images: "text-image",
  links: "text-link",
};

export const ITEM_TYPE_BORDER_COLORS: Record<string, string> = {
  snippets: "border-l-snippet",
  prompts: "border-l-prompt",
  commands: "border-l-command",
  notes: "border-l-note",
  files: "border-l-file",
  images: "border-l-image",
  links: "border-l-link",
};

export const ITEM_TYPE_DOT_COLORS: Record<string, string> = {
  snippets: "bg-snippet",
  prompts: "bg-prompt",
  commands: "bg-command",
  notes: "bg-note",
  files: "bg-file",
  images: "bg-image",
  links: "bg-link",
};

export const ITEM_TYPE_BG_COLORS: Record<string, string> = {
  snippets: "bg-snippet/10",
  prompts: "bg-prompt/10",
  commands: "bg-command/10",
  notes: "bg-note/10",
  files: "bg-file/10",
  images: "bg-image/10",
  links: "bg-link/10",
};
