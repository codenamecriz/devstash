import { Folder, FolderHeart, Layers, Star } from "lucide-react";

import { getCollectionStats } from "@/lib/db/collections";
import { getItemStats } from "@/lib/db/items";
import { requireUserId } from "@/lib/session";
import { StatCard, type StatCardProps } from "@/components/shared/StatCard";

export async function StatsCards() {
  const userId = await requireUserId();
  const [itemStats, collectionStats] = await Promise.all([
    getItemStats(userId),
    getCollectionStats(userId),
  ]);

  const stats: StatCardProps[] = [
    { label: "Items", value: itemStats.total, icon: Layers },
    { label: "Collections", value: collectionStats.total, icon: Folder },
    { label: "Favorite items", value: itemStats.favorites, icon: Star },
    { label: "Favorite collections", value: collectionStats.favorites, icon: FolderHeart },
  ];

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {stats.map((stat) => (
        <StatCard key={stat.label} {...stat} />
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
