import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { SYSTEM_ITEM_TYPE_ORDER } from "@/lib/constants/item-types";
import type { UpdateItemData } from "@/lib/validations/items";
import { Prisma } from "@/generated/prisma/client";

// Stand-in for the signed-in user until authentication is implemented
const DEMO_USER_EMAIL = "demo@devstash.io";

const RECENT_ITEMS_LIMIT = 10;
const PINNED_ITEMS_LIMIT = 10;

export interface ItemSummary {
  id: string;
  title: string;
  description: string | null;
  isFavorite: boolean;
  isPinned: boolean;
  createdAt: Date;
  type: { name: string; icon: string };
  tags: string[];
}

export interface ItemDetail extends ItemSummary {
  content: string | null;
  url: string | null;
  fileName: string | null;
  language: string | null;
  updatedAt: Date;
  collections: { id: string; name: string }[];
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

const userFilter = { user: { email: DEMO_USER_EMAIL } };

const itemSummarySelect = {
  id: true,
  title: true,
  description: true,
  isFavorite: true,
  isPinned: true,
  createdAt: true,
  itemType: { select: { name: true, icon: true } },
  tags: { select: { name: true }, orderBy: { name: "asc" } },
} as const;

const itemDetailSelect = {
  ...itemSummarySelect,
  content: true,
  url: true,
  fileName: true,
  language: true,
  updatedAt: true,
  collections: {
    select: { collection: { select: { id: true, name: true } } },
    orderBy: { collection: { name: "asc" } },
  },
} as const;

type ItemDetailRecord = Prisma.ItemGetPayload<{ select: typeof itemDetailSelect }>;

type ItemRecord = Awaited<ReturnType<typeof findItems>>[number];

function findItems(args: { where: object; take?: number }) {
  return prisma.item.findMany({
    ...args,
    where: { ...userFilter, ...args.where },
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

export async function getPinnedItems(limit = PINNED_ITEMS_LIMIT): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({ where: { isPinned: true }, take: limit });
  return items.map(toSummary);
}

export async function getRecentItems(limit = RECENT_ITEMS_LIMIT): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({ where: {}, take: limit });
  return items.map(toSummary);
}

export async function getItemsByType(typeName: string): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({ where: { itemType: { name: typeName, isSystem: true } } });
  return items.map(toSummary);
}

// Everything the item drawer shows; null when the user has no item with this id
export async function getItemDetail(id: string): Promise<ItemDetail | null> {
  await connection();

  const item = await prisma.item.findFirst({
    where: { id, ...userFilter },
    select: itemDetailSelect,
  });
  return item && toDetail(item);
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
          connectOrCreate: tags.map((name) => ({ where: { name }, create: { name } })),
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

function isNotFoundError(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";
}

// System item types with the number of the user's items of each type, in display order
export async function getSystemItemTypes(): Promise<ItemTypeSummary[]> {
  await connection();

  const types = await prisma.itemType.findMany({
    where: { isSystem: true },
    select: {
      id: true,
      name: true,
      icon: true,
      _count: { select: { items: { where: userFilter } } },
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

export async function getItemStats(): Promise<ItemStats> {
  await connection();

  const [total, favorites] = await Promise.all([
    prisma.item.count({ where: userFilter }),
    prisma.item.count({ where: { ...userFilter, isFavorite: true } }),
  ]);

  return { total, favorites };
}
