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
