import { connection } from "next/server";

import { getItemTypeLabel } from "@/lib/constants/item-types";
import { getItemsByType } from "@/lib/db/items";
import { ItemCard } from "@/components/items/ItemCard";

// Two columns from md up, once the content area (narrower with the sidebar open) has room for them
const GRID_CLASSES = "grid gap-4 md:@xl:grid-cols-2";

interface ItemsGridProps {
  typeName: string;
}

export async function ItemsGrid({ typeName }: ItemsGridProps) {
  // Request time only: Prisma calls crypto.getRandomValues(), which can't run during prerender
  await connection();
  const items = await getItemsByType(typeName);

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No {getItemTypeLabel(typeName).toLowerCase()} yet.
      </p>
    );
  }

  return (
    <div className={GRID_CLASSES}>
      {items.map((item) => (
        <ItemCard key={item.id} item={item} />
      ))}
    </div>
  );
}

export function ItemsGridSkeleton() {
  return (
    <div className={GRID_CLASSES}>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-40 animate-pulse rounded-xl border bg-card" />
      ))}
    </div>
  );
}
