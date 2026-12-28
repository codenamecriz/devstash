"use server";

import type { ZodError } from "zod";

import { auth } from "@/auth";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  updateItem as updateItemQuery,
  type ItemDetail,
} from "@/lib/db/items";
import {
  createItemSchema,
  itemIdSchema,
  updateItemSchema,
  type CreateItemInput,
  type UpdateItemInput,
} from "@/lib/validations/items";

export type CreateItemResult =
  | { success: true; data: ItemDetail; error?: never }
  | { success: false; data?: never; error: string };

export type UpdateItemResult =
  | { success: true; data: ItemDetail; error?: never }
  | { success: false; data?: never; error: string };

export type DeleteItemResult =
  | { success: true; data: null; error?: never }
  | { success: false; data?: never; error: string };

const SIGNED_OUT_ERROR = "Your session has ended. Sign in again to continue.";
const NOT_FOUND_ERROR = "This item could not be found.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

export async function createItem(data: CreateItemInput): Promise<CreateItemResult> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: SIGNED_OUT_ERROR };

  const parsed = createItemSchema.safeParse(data);
  if (!parsed.success) return { success: false, error: joinMessages(parsed.error) };

  try {
    return { success: true, data: await createItemQuery(session.user.id, parsed.data) };
  } catch (error) {
    console.error("Failed to create item:", error);
    return { success: false, error: GENERIC_ERROR };
  }
}

export async function updateItem(itemId: string, data: UpdateItemInput): Promise<UpdateItemResult> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: SIGNED_OUT_ERROR };

  const parsedId = itemIdSchema.safeParse(itemId);
  if (!parsedId.success) return { success: false, error: NOT_FOUND_ERROR };

  const parsed = updateItemSchema.safeParse(data);
  if (!parsed.success) return { success: false, error: joinMessages(parsed.error) };

  try {
    const item = await updateItemQuery(session.user.id, parsedId.data, parsed.data);
    // Same answer for a missing item and one that belongs to someone else
    if (!item) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: item };
  } catch (error) {
    console.error("Failed to update item:", error);
    return { success: false, error: GENERIC_ERROR };
  }
}

export async function deleteItem(itemId: string): Promise<DeleteItemResult> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: SIGNED_OUT_ERROR };

  const parsedId = itemIdSchema.safeParse(itemId);
  if (!parsedId.success) return { success: false, error: NOT_FOUND_ERROR };

  try {
    const deleted = await deleteItemQuery(session.user.id, parsedId.data);
    // Same answer for a missing item and one that belongs to someone else
    if (!deleted) return { success: false, error: NOT_FOUND_ERROR };
    return { success: true, data: null };
  } catch (error) {
    console.error("Failed to delete item:", error);
    return { success: false, error: GENERIC_ERROR };
  }
}

function joinMessages(error: ZodError) {
  const messages = new Set(error.issues.map((issue) => issue.message));
  return [...messages].join(". ");
}
