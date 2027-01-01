"use client";

import type { ItemSummary } from "@/lib/db/items";
import { useItemDrawer } from "@/components/items/ItemDrawerProvider";

interface ItemDrawerTriggerProps {
  item: ItemSummary;
  // Shown instead of the item title
  label?: string;
}

// The item title as a button; its ::after covers the card, which must be `relative`,
// so the whole card is clickable while the card itself stays a server component
export function ItemDrawerTrigger({ item, label = item.title }: ItemDrawerTriggerProps) {
  const openItem = useItemDrawer();

  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => openItem(item)}
      className="block max-w-full cursor-pointer truncate text-left outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring/50"
    >
      {label}
    </button>
  );
}
