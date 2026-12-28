"use client";

import { createContext, useContext, useEffect, useState } from "react";

import type { ItemSummary } from "@/lib/db/items";
import { ItemDrawer } from "@/components/items/ItemDrawer";
import { Sheet, SheetContent } from "@/components/ui/sheet";

type OpenItem = (item: ItemSummary) => void;

const ItemDrawerContext = createContext<OpenItem | null>(null);

export function useItemDrawer(): OpenItem {
  const openItem = useContext(ItemDrawerContext);
  if (!openItem) throw new Error("useItemDrawer must be used inside ItemDrawerProvider");
  return openItem;
}

export function ItemDrawerProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  // Kept after closing so the content stays visible during the slide-out
  const [item, setItem] = useState<ItemSummary | null>(null);

  // The layout outlives page changes, so browser back/forward has to close the drawer
  useEffect(() => {
    function close() {
      setOpen(false);
    }
    window.addEventListener("popstate", close);
    return () => window.removeEventListener("popstate", close);
  }, []);

  function openItem(nextItem: ItemSummary) {
    setItem(nextItem);
    setOpen(true);
  }

  return (
    <ItemDrawerContext value={openItem}>
      {children}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="right"
          className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
        >
          {item && <ItemDrawer key={item.id} item={item} onDeleted={() => setOpen(false)} />}
        </SheetContent>
      </Sheet>
    </ItemDrawerContext>
  );
}
