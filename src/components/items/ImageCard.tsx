import { cn } from "@/lib/utils";
import type { ItemSummary } from "@/lib/db/items";
import {
  getItemFileUrl,
  getItemTypeSlug,
  ITEM_TYPE_BORDER_COLORS,
} from "@/lib/constants/item-types";
import { ImageThumbnail } from "@/components/items/ImageThumbnail";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ItemDate, ItemMarkers } from "@/components/items/ItemParts";

interface ImageCardProps {
  item: ItemSummary;
}

export function ImageCard({ item }: ImageCardProps) {
  return (
    <article
      className={cn(
        "group relative min-w-0 rounded-xl border border-l-2 bg-card transition-colors duration-200 hover:bg-accent/40",
        ITEM_TYPE_BORDER_COLORS[getItemTypeSlug(item.type.name)]
      )}
    >
      {/* Clipped here rather than on the card, which would cut off the focus ring */}
      <div className="aspect-video overflow-hidden rounded-t-[calc(var(--radius-xl)-1px)] bg-muted">
        {/* The title next to it already names the image */}
        <ImageThumbnail src={getItemFileUrl(item.id)} alt="" />
      </div>

      <div className="flex items-center gap-3 px-4 py-3">
        <h2 className="min-w-0 flex-1 text-sm font-medium">
          <ItemDrawerTrigger item={item} />
        </h2>
        <ItemMarkers isPinned={item.isPinned} isFavorite={item.isFavorite} />
        <ItemDate date={item.createdAt} />
      </div>
    </article>
  );
}
