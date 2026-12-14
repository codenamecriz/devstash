import { Pin, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import { itemTypes, type MockItem } from "@/lib/mock-data";
import {
  ITEM_TYPE_BG_COLORS,
  ITEM_TYPE_BORDER_COLORS,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
} from "@/lib/constants/item-types";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

interface ItemRowProps {
  item: MockItem;
}

export function ItemRow({ item }: ItemRowProps) {
  const type = itemTypes.find((t) => t.id === item.itemTypeId);
  const Icon = type ? ITEM_TYPE_ICONS[type.icon] : null;

  return (
    <div
      className={cn(
        "flex items-start gap-4 rounded-xl border border-l-2 bg-card p-4 transition-colors duration-200 hover:bg-accent/40",
        type && ITEM_TYPE_BORDER_COLORS[type.slug]
      )}
    >
      <div
        className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-lg",
          type ? ITEM_TYPE_BG_COLORS[type.slug] : "bg-muted"
        )}
      >
        {Icon && type && <Icon className={cn("size-4", ITEM_TYPE_TEXT_COLORS[type.slug])} />}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <h3 className="truncate font-medium">{item.title}</h3>
          {item.isPinned && <Pin className="size-3.5 shrink-0 text-muted-foreground" />}
          {item.isFavorite && <Star className="size-3.5 shrink-0 fill-yellow-400 text-yellow-400" />}
        </div>
        <p className="mt-0.5 truncate text-sm text-muted-foreground">{item.description}</p>
        {item.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <span key={tag} className="rounded-md bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>

      <time dateTime={item.createdAt} className="shrink-0 text-xs text-muted-foreground">
        {DATE_FORMAT.format(new Date(item.createdAt))}
      </time>
    </div>
  );
}
