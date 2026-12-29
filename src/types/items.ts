import type { ItemDetail } from "@/lib/db/items";

// ItemDetail as it arrives over JSON: dates are ISO strings
export type ItemDetailJson = Omit<ItemDetail, "createdAt" | "updatedAt"> & {
  createdAt: string;
  updatedAt: string;
};

// GET /api/items/[id]
export type ItemDetailResponse<T = ItemDetailJson> =
  | { success: true; data: T; error?: never }
  | { success: false; data?: never; error: string };

// POST /api/upload; the key identifies the stored file when creating the item
export type UploadResponse =
  | { success: true; data: { key: string }; error?: never }
  | { success: false; data?: never; error: string };
