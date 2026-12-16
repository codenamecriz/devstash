import Link from "next/link";
import { MoreHorizontal, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CollectionSummary } from "@/lib/db/collections";
import {
  getItemTypeSlug,
  ITEM_TYPE_BORDER_COLORS,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
} from "@/lib/constants/item-types";

interface CollectionCardProps {
  collection: CollectionSummary;
}

export function CollectionCard({ collection }: CollectionCardProps) {
  const primary = collection.types[0];

  return (
    <Link
      href={`/collections/${collection.id}`}
      className={cn(
        "group relative block rounded-xl border border-l-2 bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-accent/40 hover:shadow-lg",
        primary && ITEM_TYPE_BORDER_COLORS[getItemTypeSlug(primary.name)]
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="flex items-center gap-1.5 font-medium">
            <span className="truncate">{collection.name}</span>
            {collection.isFavorite && (
              <Star className="size-3.5 shrink-0 fill-yellow-400 text-yellow-400" />
            )}
          </h3>
          <p className="text-sm text-muted-foreground">
            {collection.itemCount} {collection.itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <MoreHorizontal className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      {collection.description && (
        <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{collection.description}</p>
      )}
      <div className="mt-3 flex gap-2">
        {collection.types.map((type) => {
          const Icon = ITEM_TYPE_ICONS[type.icon];
          if (!Icon) return null;
          return (
            <Icon
              key={type.id}
              aria-label={type.name}
              className={cn("size-4", ITEM_TYPE_TEXT_COLORS[getItemTypeSlug(type.name)])}
            />
          );
        })}
      </div>
    </Link>
  );
}
