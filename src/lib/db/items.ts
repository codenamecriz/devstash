import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import {
  isFileItemType,
  SYSTEM_ITEM_TYPE_ORDER,
  URL_ITEM_TYPES,
  type UploadItemType,
} from "@/lib/constants/item-types";
import type { CreateItemData, UpdateItemData } from "@/lib/validations/items";
import { Prisma } from "@/generated/prisma/client";

const RECENT_ITEMS_LIMIT = 10;
const PINNED_ITEMS_LIMIT = 10;

export interface ItemSummary {
  id: string;
  title: string;
  description: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: Date;
  // Only set for files and images
  fileName: string | null;
  fileSize: number | null;
  type: { name: string; icon: string };
  tags: string[];
}

export interface ItemDetail extends ItemSummary {
  content: string | null;
  url: string | null;
  language: string | null;
  updatedAt: Date;
  collections: { id: string; name: string }[];
}

// An uploaded file in place of the key the client sends. fileUrl holds the R2 object key,
// not a public URL: files are only served through /api/items/[id]/file.
interface NewFileItem extends Pick<CreateItemData, "title" | "description" | "tags"> {
  type: UploadItemType;
  fileUrl: string;
  fileName: string;
  fileSize: number;
}

export type NewItemData = Exclude<CreateItemData, { type: UploadItemType }> | NewFileItem;

export interface ItemFile {
  key: string;
  fileName: string;
}

export interface ItemStats {
  total: number;
  favorites: number;
}

export interface ItemTypeSummary {
  id: string;
  name: string;
  icon: string;
  itemCount: number;
}

const itemSummarySelect = {
  id: true,
  title: true,
  description: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  fileName: true,
  fileSize: true,
  itemType: { select: { name: true, icon: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} as const;

const itemDetailSelect = {
  ...itemSummarySelect,
  content: true,
  url: true,
  language: true,
  updatedAt: true,
  collections: {
    select: { collection: { select: { id: true, name: true } } },
    orderBy: { collection: { name: "asc" } },
  },
} as const;

type ItemDetailRecord = Prisma.ItemGetPayload<{ select: typeof itemDetailSelect }>;

type ItemRecord = Awaited<ReturnType<typeof findItems>>[number];

function findItems(args: { where: Prisma.ItemWhereInput & { userId: string }; take?: number }) {
  return prisma.item.findMany({
    ...args,
    orderBy: { createdAt: "desc" },
    select: itemSummarySelect,
  });
}

function toSummary({ itemType, tags, ...item }: ItemRecord): ItemSummary {
  return { ...item, type: itemType, tags: tags.map((t) => t.name) };
}

function toDetail({ itemType, tags, collections, ...item }: ItemDetailRecord): ItemDetail {
  return {
    ...item,
    type: itemType,
    tags: tags.map((t) => t.name),
    collections: collections.map((c) => c.collection),
  };
}

export async function getPinnedItems(
  userId: string,
  limit = PINNED_ITEMS_LIMIT,
): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({ where: { userId, isPinned: true }, take: limit });
  return items.map(toSummary);
}

export async function getRecentItems(
  userId: string,
  limit = RECENT_ITEMS_LIMIT,
): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({ where: { userId }, take: limit });
  return items.map(toSummary);
}

export async function getItemsByType(userId: string, typeName: string): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({
    where: { userId, itemType: { name: typeName, isSystem: true } },
  });
  return items.map(toSummary);
}

// Everything the item drawer shows; null when the user has no item with this id
export async function getItemDetail(userId: string, id: string): Promise<ItemDetail | null> {
  await connection();

  const item = await prisma.item.findFirst({
    where: { id, userId },
    select: itemDetailSelect,
  });
  return item && toDetail(item);
}

// Null when the user has no item with this id or it has no file
export async function getItemFile(userId: string, id: string): Promise<ItemFile | null> {
  await connection();

  const item = await prisma.item.findFirst({
    where: { id, userId },
    select: { fileUrl: true, fileName: true },
  });
  return item?.fileUrl ? { key: item.fileUrl, fileName: item.fileName ?? "file" } : null;
}

function getContentType(typeName: string) {
  if (isFileItemType(typeName)) return "FILE";
  return URL_ITEM_TYPES.includes(typeName) ? "URL" : "TEXT";
}

export async function createItem(
  userId: string,
  { type, tags, ...fields }: NewItemData,
): Promise<ItemDetail> {
  const itemType = await prisma.itemType.findFirstOrThrow({
    where: { name: type, isSystem: true },
    select: { id: true },
  });

  const item = await prisma.item.create({
    data: {
      ...fields,
      contentType: getContentType(type),
      userId,
      itemTypeId: itemType.id,
      tags: { connectOrCreate: toTagConnections(tags) },
    },
    select: itemDetailSelect,
  });
  return toDetail(item);
}

// Replaces the item's tags; undefined fields stay unchanged.
// Null when the user has no item with this id.
export async function updateItem(
  userId: string,
  id: string,
  { tags, ...fields }: UpdateItemData,
): Promise<ItemDetail | null> {
  try {
    const item = await prisma.item.update({
      where: { id, userId },
      data: {
        ...fields,
        tags: {
          set: [],
          connectOrCreate: toTagConnections(tags),
        },
      },
      select: itemDetailSelect,
    });
    return toDetail(item);
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}

// Null when the user has no item with this id. Collection links go with the item;
// collections and tags stay. The caller deletes the file from R2.
export async function deleteItem(
  userId: string,
  id: string,
): Promise<{ fileKey: string | null } | null> {
  try {
    const { fileUrl } = await prisma.item.delete({
      where: { id, userId },
      select: { fileUrl: true },
    });
    return { fileKey: fileUrl };
  } catch (error) {
    if (isNotFoundError(error)) return null;
    throw error;
  }
}

function toTagConnections(tags: string[]) {
  return tags.map((name) => ({ where: { name }, create: { name } }));
}

function isNotFoundError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

// System item types with the number of the user's items of each type, in display order
export async function getSystemItemTypes(userId: string): Promise<ItemTypeSummary[]> {
  await connection();

  const types = await prisma.itemType.findMany({
    where: { isSystem: true },
    select: {
      id: true,
      name: true,
      icon: true,
      _count: { select: { items: { where: { userId } } } },
    },
  });

  return types
    .map(({ _count, ...type }) => ({ ...type, itemCount: _count.items }))
    .sort((a, b) => typeOrder(a.name) - typeOrder(b.name));
}

function typeOrder(name: string): number {
  const index = SYSTEM_ITEM_TYPE_ORDER.indexOf(name);
  return index === -1 ? SYSTEM_ITEM_TYPE_ORDER.length : index;
}

export async function getItemStats(userId: string): Promise<ItemStats> {
  await connection();

  const [total, favorites] = await Promise.all([
    prisma.item.count({ where: { userId } }),
    prisma.item.count({ where: { userId, isFavorite: true } }),
  ]);

  return { total, favorites };
}
