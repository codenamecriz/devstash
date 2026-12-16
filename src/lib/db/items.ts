import { connection } from "next/server";

import { prisma } from "@/lib/prisma";

// Stand-in for the signed-in user until authentication is implemented
const DEMO_USER_EMAIL = "demo@devstash.io";

const RECENT_ITEMS_LIMIT = 10;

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

export interface ItemStats {
  total: number;
  favorites: number;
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

export async function getPinnedItems(): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({ where: { isPinned: true } });
  return items.map(toSummary);
}

export async function getRecentItems(limit = RECENT_ITEMS_LIMIT): Promise<ItemSummary[]> {
  await connection();
  const items = await findItems({ where: {}, take: limit });
  return items.map(toSummary);
}

export async function getItemStats(): Promise<ItemStats> {
  await connection();

  const [total, favorites] = await Promise.all([
    prisma.item.count({ where: userFilter }),
    prisma.item.count({ where: { ...userFilter, isFavorite: true } }),
  ]);

  return { total, favorites };
}
