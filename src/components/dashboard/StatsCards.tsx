import { Folder, FolderHeart, Layers, Star, type LucideIcon } from "lucide-react";
import { connection } from "next/server";

import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";

interface Stat {
  label: string;
  value: number;
  icon: LucideIcon;
}

export async function StatsCards() {
  // Request time only: Prisma calls crypto.getRandomValues(), which can't run during prerender
  await connection();
  const [itemStats, collectionStats] = await Promise.all([getItemStats(), getCollectionStats()]);

  const stats: Stat[] = [
    { label: "Items", value: itemStats.total, icon: Layers },
    { label: "Collections", value: collectionStats.total, icon: Folder },
    { label: "Favorite items", value: itemStats.favorites, icon: Star },
    { label: "Favorite collections", value: collectionStats.favorites, icon: FolderHeart },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map(({ label, value, icon: Icon }) => (
        <div key={label} className="flex items-center gap-4 rounded-xl border bg-card p-5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
            <Icon className="size-4 text-muted-foreground" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-semibold tabular-nums">{value}</p>
            <p className="truncate text-sm text-muted-foreground">{label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function StatsCardsSkeleton() {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-20.5 animate-pulse rounded-xl border bg-card" />
      ))}
    </div>
  );
}
