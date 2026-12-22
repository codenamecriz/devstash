import { Folder, Layers, type LucideIcon } from "lucide-react";

import type { Profile } from "@/lib/db/profile";
import {
  getItemTypeLabel,
  getItemTypeSlug,
  ITEM_TYPE_BG_COLORS,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
} from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";

const TYPE_GRID_CLASSES = "grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

interface ProfileStatsProps {
  stats: Profile["stats"];
}

interface TotalStat {
  label: string;
  value: number;
  icon: LucideIcon;
}

export function ProfileStats({ stats }: ProfileStatsProps) {
  const totals: TotalStat[] = [
    { label: "Items", value: stats.items, icon: Layers },
    { label: "Collections", value: stats.collections, icon: Folder },
  ];

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Usage</h2>

      <div className="grid grid-cols-2 gap-4">
        {totals.map(({ label, value, icon: Icon }) => (
          <div key={label} className="flex items-center gap-4 rounded-xl border bg-card p-5">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Icon className="size-4 text-muted-foreground" />
            </div>
            <div className="min-w-0">
              <p className="text-2xl font-semibold tabular-nums">{value}</p>
              <p className="truncate text-sm text-muted-foreground">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <ul aria-label="Items by type" className={TYPE_GRID_CLASSES}>
        {stats.types.map((type) => {
          const slug = getItemTypeSlug(type.name);
          const Icon = ITEM_TYPE_ICONS[type.icon] ?? Layers;

          return (
            <li key={type.id} className="flex items-center gap-3 rounded-lg border bg-card px-4 py-3">
              <span
                className={cn(
                  "flex size-8 shrink-0 items-center justify-center rounded-md",
                  ITEM_TYPE_BG_COLORS[slug],
                )}
              >
                <Icon className={cn("size-4", ITEM_TYPE_TEXT_COLORS[slug])} />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">{getItemTypeLabel(type.name)}</span>
              <span className="text-sm font-medium tabular-nums">{type.itemCount}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function ProfileStatsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="h-7 w-20 animate-pulse rounded bg-muted" />
      <div className="grid grid-cols-2 gap-4">
        {Array.from({ length: 2 }, (_, i) => (
          <div key={i} className="h-20.5 animate-pulse rounded-xl border bg-card" />
        ))}
      </div>
      <div className={TYPE_GRID_CLASSES}>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="h-14 animate-pulse rounded-lg border bg-card" />
        ))}
      </div>
    </div>
  );
}
