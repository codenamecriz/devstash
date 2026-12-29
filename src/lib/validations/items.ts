import { z } from "zod";

import { FILE_ITEM_TYPES } from "@/lib/constants/item-types";

// Missing fields stay undefined (left unchanged); blank text is stored as null
const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable()
  .optional();

// Not trimmed: leading whitespace can be part of the code
const optionalContent = z
  .string()
  .transform((value) => (value.trim() ? value : null))
  .nullable()
  .optional();

// The drawer renders the URL as a link, so only web URLs are allowed (no javascript:)
const webUrl = z.url({
  protocol: /^https?$/,
  error: "Enter a valid URL starting with http:// or https://",
});

const commonFields = {
  title: z.string().trim().min(1, "Title is required"),
  description: optionalText,
  tags: z
    .array(z.string().trim().min(1, "Tags cannot be empty"))
    .transform((tags) => [...new Set(tags)]),
};

export const itemIdSchema = z.string().min(1);

export const updateItemSchema = z.object({
  ...commonFields,
  content: optionalContent,
  url: optionalText.pipe(webUrl.nullable().optional()),
  language: optionalText,
});

// Fields the chosen type doesn't have are dropped
export const createItemSchema = z.discriminatedUnion(
  "type",
  [
    z.object({
      type: z.enum(["snippet", "command"]),
      ...commonFields,
      content: optionalContent,
      language: optionalText,
    }),
    z.object({ type: z.enum(["prompt", "note"]), ...commonFields, content: optionalContent }),
    z.object({
      type: z.literal("link"),
      ...commonFields,
      url: z.string("URL is required").trim().min(1, "URL is required").pipe(webUrl),
    }),
    z.object({
      type: z.enum(FILE_ITEM_TYPES),
      ...commonFields,
      // Returned by POST /api/upload
      fileKey: z.string("Choose a file to upload").min(1, "Choose a file to upload"),
    }),
  ],
  { error: "Choose an item type" },
);

export type UpdateItemInput = z.input<typeof updateItemSchema>;
export type UpdateItemData = z.output<typeof updateItemSchema>;
export type CreateItemInput = z.input<typeof createItemSchema>;
export type CreateItemData = z.output<typeof createItemSchema>;
