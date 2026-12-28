import { z } from "zod";

// Missing fields stay undefined (left unchanged); blank text is stored as null
const optionalText = z
  .string()
  .trim()
  .transform((value) => value || null)
  .nullable()
  .optional();

export const itemIdSchema = z.string().min(1);

export const updateItemSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  description: optionalText,
  // Not trimmed: leading whitespace can be part of the code
  content: z
    .string()
    .transform((value) => (value.trim() ? value : null))
    .nullable()
    .optional(),
  // The drawer renders the URL as a link, so only web URLs are allowed (no javascript:)
  url: optionalText.pipe(
    z
      .url({ protocol: /^https?$/, error: "Enter a valid URL starting with http:// or https://" })
      .nullable()
      .optional(),
  ),
  language: optionalText,
  tags: z
    .array(z.string().trim().min(1, "Tags cannot be empty"))
    .transform((tags) => [...new Set(tags)]),
});

export type UpdateItemInput = z.input<typeof updateItemSchema>;
export type UpdateItemData = z.output<typeof updateItemSchema>;
