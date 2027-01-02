import { cn } from "@/lib/utils";
import type { ItemSummary } from "@/lib/db/items";
import { getItemTypeSlug, ITEM_TYPE_BORDER_COLORS } from "@/lib/constants/item-types";
import { CopyItemButton } from "@/components/items/CopyItemButton";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ItemDate, ItemMarkers, ItemTags, ItemTypeIcon } from "@/components/items/ItemParts";

interface ItemRowProps {
  item: ItemSummary;
}

export function ItemRow({ item }: ItemRowProps) {
  return (
    <div
      className={cn(
        "relative flex items-start gap-4 rounded-xl border border-l-2 bg-card p-4 transition-colors duration-200 hover:bg-accent/40",
        ITEM_TYPE_BORDER_COLORS[getItemTypeSlug(item.type.name)]
      )}
    >
      <ItemTypeIcon type={item.type} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="min-w-0 font-medium">
            <ItemDrawerTrigger item={item} />
          </h3>
          <ItemMarkers isPinned={item.isPinned} isFavorite={item.isFavorite} />
        </div>
        {item.description && (
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{item.description}</p>
        )}
        <ItemTags tags={item.tags} className="mt-2" />
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <ItemDate date={item.createdAt} />
        <CopyItemButton item={item} className="-my-1" />
      </div>
    </div>
  );
}
