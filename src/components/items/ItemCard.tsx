import { cn } from "@/lib/utils";
import type { ItemSummary } from "@/lib/db/items";
import { getItemTypeSlug, ITEM_TYPE_BORDER_COLORS } from "@/lib/constants/item-types";
import { CopyItemButton } from "@/components/items/CopyItemButton";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ItemDate, ItemMarkers, ItemTags, ItemTypeIcon } from "@/components/items/ItemParts";

interface ItemCardProps {
  item: ItemSummary;
}

export function ItemCard({ item }: ItemCardProps) {
  return (
    <article
      className={cn(
        "relative flex min-w-0 flex-col rounded-xl border border-l-2 bg-card p-5 transition-colors duration-200 hover:bg-accent/40",
        ITEM_TYPE_BORDER_COLORS[getItemTypeSlug(item.type.name)]
      )}
    >
      <div className="flex items-center gap-3">
        <ItemTypeIcon type={item.type} className="size-9" />
        <h2 className="min-w-0 flex-1 font-medium">
          <ItemDrawerTrigger item={item} />
        </h2>
        <ItemMarkers isPinned={item.isPinned} isFavorite={item.isFavorite} />
        <CopyItemButton item={item} className="-mr-1.5" />
      </div>

      {item.description && (
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
      )}

      <div className="mt-auto flex items-end gap-4 pt-4">
        <ItemTags tags={item.tags} className="min-w-0" />
        <div className="ml-auto flex shrink-0">
          <ItemDate date={item.createdAt} />
        </div>
      </div>
    </article>
  );
}
