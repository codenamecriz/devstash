import { connection } from "next/server";

import { prisma } from "@/lib/prisma";

// Stand-in for the signed-in user until authentication is implemented
const DEMO_USER_EMAIL = "demo@devstash.io";

const RECENT_COLLECTIONS_LIMIT = 6;

export interface CollectionType {
  id: string;
  name: string;
  icon: string;
  itemCount: number;
}

export interface CollectionSummary {
  id: string;
  name: string;
  description: string | null;
  isFavorite: boolean;
  itemCount: number;
  // Types present in the collection, most used first (drives card color + icons)
  types: CollectionType[];
}

export interface CollectionStats {
  total: number;
  favorites: number;
}

const userFilter = { user: { email: DEMO_USER_EMAIL } };

export async function getRecentCollections(
  limit = RECENT_COLLECTIONS_LIMIT
): Promise<CollectionSummary[]> {
  await connection();

  const collections = await prisma.collection.findMany({
    where: userFilter,
    orderBy: { updatedAt: "desc" },
    take: limit,
    select: {
      id: true,
      name: true,
      description: true,
      isFavorite: true,
      items: {
        select: {
          item: { select: { itemType: { select: { id: true, name: true, icon: true } } } },
        },
      },
    },
  });

  return collections.map(({ items, ...collection }) => ({
    ...collection,
    itemCount: items.length,
    types: countTypes(items.map(({ item }) => item.itemType)),
  }));
}

export async function getCollectionStats(): Promise<CollectionStats> {
  await connection();

  const [total, favorites] = await Promise.all([
    prisma.collection.count({ where: userFilter }),
    prisma.collection.count({ where: { ...userFilter, isFavorite: true } }),
  ]);

  return { total, favorites };
}

function countTypes(types: Omit<CollectionType, "itemCount">[]): CollectionType[] {
  const counts = new Map<string, CollectionType>();

  for (const type of types) {
    const existing = counts.get(type.id);
    if (existing) existing.itemCount++;
    else counts.set(type.id, { ...type, itemCount: 1 });
  }

  return [...counts.values()].sort(
    (a, b) => b.itemCount - a.itemCount || a.name.localeCompare(b.name)
  );
}
