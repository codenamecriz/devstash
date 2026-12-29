"use server";

import type { ZodError } from "zod";

import { auth } from "@/auth";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  updateItem as updateItemQuery,
  type ItemDetail,
  type NewItemData,
} from "@/lib/db/items";
import { deleteStoredFile, getStoredFileInfo, isOwnFileKey } from "@/lib/r2";
import {
  createItemSchema,
  itemIdSchema,
  updateItemSchema,
  type CreateItemData,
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
const FILE_NOT_FOUND_ERROR = "The uploaded file could not be found. Please try again.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

export async function createItem(data: CreateItemInput): Promise<CreateItemResult> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: SIGNED_OUT_ERROR };

  const parsed = createItemSchema.safeParse(data);
  if (!parsed.success) return { success: false, error: joinMessages(parsed.error) };

  try {
    const item = await toNewItem(session.user.id, parsed.data);
    if (!item) return { success: false, error: FILE_NOT_FOUND_ERROR };
    return { success: true, data: await saveNewItem(session.user.id, item) };
  } catch (error) {
    console.error("Failed to create item:", error);
    return { success: false, error: GENERIC_ERROR };
  }
}

// Name and size come from R2, not from the client. Null when the user has no such upload.
async function toNewItem(userId: string, data: CreateItemData): Promise<NewItemData | null> {
  if (!("fileKey" in data)) return data;

  const { fileKey, ...item } = data;
  const info = isOwnFileKey(userId, item.type, fileKey) && (await getStoredFileInfo(fileKey));
  return info ? { ...item, ...info, fileUrl: fileKey } : null;
}

async function saveNewItem(userId: string, item: NewItemData): Promise<ItemDetail> {
  try {
    return await createItemQuery(userId, item);
  } catch (error) {
    // Retrying uploads the file again, so this copy would be left behind
    if ("fileUrl" in item) await deleteStoredFile(item.fileUrl);
    throw error;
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
    if (deleted.fileKey) await deleteStoredFile(deleted.fileKey);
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
