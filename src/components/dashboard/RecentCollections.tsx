import { getRecentCollections } from "@/lib/db/collections";
import { requireUserId } from "@/lib/session";
import { CollectionCard } from "@/components/dashboard/CollectionCard";

const GRID_CLASSES = "grid gap-4 sm:grid-cols-2 lg:grid-cols-3";

export async function RecentCollections() {
  const userId = await requireUserId();
  const collections = await getRecentCollections(userId);

  if (collections.length === 0) {
    return <p className="text-sm text-muted-foreground">No collections yet.</p>;
  }

  return (
    <div className={GRID_CLASSES}>
      {collections.map((c) => (
        <CollectionCard key={c.id} collection={c} />
      ))}
    </div>
  );
}

export function RecentCollectionsSkeleton() {
  return (
    <div className={GRID_CLASSES}>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-36 animate-pulse rounded-xl border bg-card" />
      ))}
    </div>
  );
}
