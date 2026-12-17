"use client";

import { use } from "react";

import type { ItemTypeSummary } from "@/lib/db/items";
import {
  getItemTypeLabel,
  getItemTypeSlug,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
  PRO_ITEM_TYPES,
  SYSTEM_ITEM_TYPE_ORDER,
} from "@/lib/constants/item-types";
import { Badge } from "@/components/ui/badge";
import { SidebarLink } from "@/components/dashboard/SidebarLink";
import { SidebarSection } from "@/components/dashboard/SidebarSection";

interface SidebarTypesProps {
  itemTypes: Promise<ItemTypeSummary[]>;
  onNavigate?: () => void;
}

export function SidebarTypes({ itemTypes, onNavigate }: SidebarTypesProps) {
  const types = use(itemTypes);

  return (
    <SidebarSection title="Types">
      {types.map((type) => {
        const Icon = ITEM_TYPE_ICONS[type.icon];
        const slug = getItemTypeSlug(type.name);
        return (
          <SidebarLink
            key={type.id}
            href={`/items/${slug}`}
            icon={Icon && <Icon className={`size-4 ${ITEM_TYPE_TEXT_COLORS[slug]}`} />}
            label={getItemTypeLabel(type.name)}
            trailing={
              <span className="flex items-center gap-2">
                {PRO_ITEM_TYPES.includes(type.name) && <ProBadge />}
                <Count value={type.itemCount} />
              </span>
            }
            onNavigate={onNavigate}
          />
        );
      })}
    </SidebarSection>
  );
}

export function SidebarTypesSkeleton() {
  return (
    <SidebarSection title="Types">
      {SYSTEM_ITEM_TYPE_ORDER.map((name) => (
        <div key={name} className="flex items-center gap-3 px-2 py-1.5 collapsed:justify-center collapsed:py-2">
          <div className="size-4 animate-pulse rounded bg-muted" />
          <div className="h-3.5 flex-1 animate-pulse rounded bg-muted collapsed:hidden" />
        </div>
      ))}
    </SidebarSection>
  );
}

function ProBadge() {
  return (
    <Badge
      variant="outline"
      className="h-4 px-1.5 text-[10px] font-semibold tracking-wide text-muted-foreground"
    >
      PRO
    </Badge>
  );
}

export function Count({ value }: { value: number }) {
  return <span className="text-xs text-muted-foreground tabular-nums">{value}</span>;
}
