import { connection } from "next/server";

import { prisma } from "@/lib/prisma";
import { SYSTEM_ITEM_TYPE_ORDER } from "@/lib/constants/item-types";

export interface ProfileTypeCount {
  id: string;
  name: string;
  icon: string;
  itemCount: number;
}

export interface Profile {
  name: string | null;
  email: string;
  image: string | null;
  createdAt: Date;
  // True for email/password accounts; the hash itself never leaves this module
  hasPassword: boolean;
  stats: {
    items: number;
    collections: number;
    types: ProfileTypeCount[];
  };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  await connection();

  const [user, items, collections, types] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        email: true,
        image: true,
        createdAt: true,
        password: true,
      },
    }),
    prisma.item.count({ where: { userId } }),
    prisma.collection.count({ where: { userId } }),
    getTypeCounts(userId),
  ]);

  if (!user) return null;

  const { password, ...info } = user;

  return {
    ...info,
    hasPassword: password !== null,
    stats: { items, collections, types },
  };
}

// Every system type with the user's item count, in display order (zero counts included)
async function getTypeCounts(userId: string): Promise<ProfileTypeCount[]> {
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
