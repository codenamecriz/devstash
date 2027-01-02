import { connection } from "next/server";

import { getSystemItemTypes, type ItemTypeSummary } from "@/lib/db/items";
import { prisma } from "@/lib/prisma";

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
    types: ItemTypeSummary[];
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
    getSystemItemTypes(userId),
  ]);

  if (!user) return null;

  const { password, ...info } = user;

  return {
    ...info,
    hasPassword: password !== null,
    stats: { items, collections, types },
  };
}
