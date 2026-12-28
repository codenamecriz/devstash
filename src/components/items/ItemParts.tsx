import { Pin, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ItemSummary } from "@/lib/db/items";
import {
  getItemTypeSlug,
  ITEM_TYPE_BG_COLORS,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
} from "@/lib/constants/item-types";

// Pieces shared by ItemRow (dashboard) and ItemCard (items list)

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

interface ItemTypeIconProps {
  type: ItemSummary["type"];
  className?: string;
}

export function ItemTypeIcon({ type, className }: ItemTypeIconProps) {
  const slug = getItemTypeSlug(type.name);
  const Icon = ITEM_TYPE_ICONS[type.icon];

  return (
    <div
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-lg",
        ITEM_TYPE_BG_COLORS[slug] ?? "bg-muted",
        className
      )}
    >
      {Icon && <Icon className={cn("size-4", ITEM_TYPE_TEXT_COLORS[slug])} />}
    </div>
  );
}

export function ItemMarkers({ isPinned, isFavorite }: Pick<ItemSummary, "isPinned" | "isFavorite">) {
  return (
    <>
      {isPinned && <Pin className="size-3.5 shrink-0 text-muted-foreground" />}
      {isFavorite && <Star className="size-3.5 shrink-0 fill-yellow-400 text-yellow-400" />}
    </>
  );
}

interface ItemTagsProps {
  tags: string[];
  className?: string;
}

export function ItemTags({ tags, className }: ItemTagsProps) {
  if (tags.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map((tag) => (
        <span key={tag} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {tag}
        </span>
      ))}
    </div>
  );
}

export function ItemDate({ date }: { date: Date }) {
  return (
    <time dateTime={date.toISOString()} className="shrink-0 text-xs text-muted-foreground">
      {DATE_FORMAT.format(date)}
    </time>
  );
}
