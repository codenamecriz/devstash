import { itemTypes } from "@/lib/mock-data";
import { ITEM_TYPE_ICONS, ITEM_TYPE_TEXT_COLORS } from "@/lib/constants/item-types";
import { SidebarLink } from "@/components/dashboard/SidebarLink";
import { SidebarSection } from "@/components/dashboard/SidebarSection";

interface SidebarTypesProps {
  onNavigate?: () => void;
}

export function SidebarTypes({ onNavigate }: SidebarTypesProps) {
  return (
    <SidebarSection title="Types">
      {itemTypes.map((type) => {
        const Icon = ITEM_TYPE_ICONS[type.icon];
        return (
          <SidebarLink
            key={type.id}
            href={`/items/${type.slug}`}
            icon={<Icon className={`size-4 ${ITEM_TYPE_TEXT_COLORS[type.slug]}`} />}
            label={`${type.name}s`}
            trailing={<Count value={type.itemCount} />}
            onNavigate={onNavigate}
          />
        );
      })}
    </SidebarSection>
  );
}

export function Count({ value }: { value: number }) {
  return <span className="text-xs text-muted-foreground tabular-nums">{value}</span>;
}
