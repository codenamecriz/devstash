import { getItemTypeLabel } from "@/lib/constants/item-types";
import { getItemsByType } from "@/lib/db/items";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";
import { FileRow } from "@/components/items/FileRow";
import { ImageCard } from "@/components/items/ImageCard";
import { ItemCard } from "@/components/items/ItemCard";

// Two columns from md up, once the content area (narrower with the sidebar open) has room for them
const GRID_CLASSES = "grid gap-4 md:@xl:grid-cols-2";
// Images: one, two or three columns, depending on the width of the content area
const IMAGE_GRID_CLASSES = "grid gap-4 @md:grid-cols-2 @2xl:grid-cols-3";
// Files: a single list; the rows round their own corners, as clipping would cut off the focus ring
const FILE_LIST_CLASSES =
  "divide-y rounded-xl border bg-card *:first:rounded-t-[calc(var(--radius-xl)-1px)] *:last:rounded-b-[calc(var(--radius-xl)-1px)]";

interface ItemsGridProps {
  typeName: string;
}

export async function ItemsGrid({ typeName }: ItemsGridProps) {
  const userId = await requireUserId();
  const items = await getItemsByType(userId, typeName);

  if (items.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No {getItemTypeLabel(typeName).toLowerCase()} yet.
      </p>
    );
  }

  if (typeName === "file") {
    return (
      <div className={FILE_LIST_CLASSES}>
        {items.map((item) => (
          <FileRow key={item.id} item={item} />
        ))}
      </div>
    );
  }

  const isGallery = typeName === "image";
  const Card = isGallery ? ImageCard : ItemCard;

  return (
    <div className={isGallery ? IMAGE_GRID_CLASSES : GRID_CLASSES}>
      {items.map((item) => (
        <Card key={item.id} item={item} />
      ))}
    </div>
  );
}

// Without a type (not known yet) it shows the regular cards
export function ItemsGridSkeleton({ typeName }: Partial<ItemsGridProps>) {
  if (typeName === "file") {
    return (
      <div className={cn(FILE_LIST_CLASSES, "animate-pulse")}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="h-16" />
        ))}
      </div>
    );
  }

  const isGallery = typeName === "image";

  return (
    <div className={isGallery ? IMAGE_GRID_CLASSES : GRID_CLASSES}>
      {Array.from({ length: 6 }, (_, i) => (
        <div
          key={i}
          className={cn(
            "animate-pulse rounded-xl border bg-card",
            isGallery ? "aspect-3/2" : "h-40"
          )}
        />
      ))}
    </div>
  );
}
