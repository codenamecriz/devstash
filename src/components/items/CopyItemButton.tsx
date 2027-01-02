"use client";

import { useState } from "react";
import { Copy } from "lucide-react";

import type { ItemSummary } from "@/lib/db/items";
import { copyItemToClipboard } from "@/lib/clipboard";
import { isFileItemType } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface CopyItemButtonProps {
  item: Pick<ItemSummary, "id" | "title" | "type">;
  className?: string;
}

// Copies the item's content or URL without opening the drawer; files and images have no text
export function CopyItemButton({ item, className }: CopyItemButtonProps) {
  const [isCopying, setIsCopying] = useState(false);

  if (isFileItemType(item.type.name)) return null;

  async function handleCopy() {
    setIsCopying(true);
    await copyItemToClipboard(item.id);
    setIsCopying(false);
  }

  return (
    // Positioned, so it sits above the trigger that covers the card
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={`Copy ${item.title}`}
      disabled={isCopying}
      onClick={handleCopy}
      className={cn("relative shrink-0 text-muted-foreground", className)}
    >
      <Copy />
    </Button>
  );
}
