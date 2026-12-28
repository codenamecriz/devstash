import { useId } from "react";

import {
  CREATABLE_ITEM_TYPES,
  getItemTypeSlug,
  ITEM_TYPE_ICONS,
  ITEM_TYPE_TEXT_COLORS,
} from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";

export type CreatableItemType = (typeof CREATABLE_ITEM_TYPES)[number]["name"];

interface ItemTypeSelectorProps {
  value: CreatableItemType;
  onChange: (type: CreatableItemType) => void;
}

export function ItemTypeSelector({ value, onChange }: ItemTypeSelectorProps) {
  const groupName = useId();

  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm leading-none font-medium">Type</legend>
      <div className="flex flex-wrap gap-2">
        {CREATABLE_ITEM_TYPES.map(({ name, icon }) => {
          const Icon = ITEM_TYPE_ICONS[icon];
          return (
            <label
              key={name}
              className="relative flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-muted-foreground capitalize transition-colors hover:bg-muted has-checked:border-foreground/40 has-checked:bg-muted has-checked:text-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:pointer-events-none has-disabled:opacity-50"
            >
              <input
                type="radio"
                name={groupName}
                value={name}
                checked={value === name}
                onChange={() => onChange(name)}
                className="sr-only"
              />
              <Icon className={cn("size-4", ITEM_TYPE_TEXT_COLORS[getItemTypeSlug(name)])} />
              {name}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
