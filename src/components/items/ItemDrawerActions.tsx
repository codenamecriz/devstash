"use client";

import { Copy, Download, Pencil, Pin, Star } from "lucide-react";

import { copyToClipboard } from "@/lib/clipboard";
import { getItemFileUrl, isFileItemType } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { Button, buttonVariants } from "@/components/ui/button";

interface ItemDrawerActionsProps {
  itemId: string;
  typeName: string;
  title: string;
  isFavorite: boolean;
  isPinned: boolean;
  // Undefined while loading, null when the item has nothing to copy
  copyText?: string | null;
  // Undefined while the item is still loading
  onEdit?: () => void;
  onDeleted: () => void;
}

// Favorite and Pin are display only for now
export function ItemDrawerActions({
  itemId,
  typeName,
  title,
  isFavorite,
  isPinned,
  copyText,
  onEdit,
  onDeleted,
}: ItemDrawerActionsProps) {
  return (
    <div className="flex items-center border-b px-2 pb-3 sm:gap-1 sm:px-4">
      <Button variant="ghost" className={cn(isFavorite && "text-yellow-400 hover:text-yellow-400")}>
        <Star className={cn(isFavorite && "fill-current")} />
        Favorite
      </Button>
      <Button variant="ghost">
        <Pin className={cn(isPinned && "fill-current")} />
        Pin
      </Button>
      {isFileItemType(typeName) ? (
        <a
          href={`${getItemFileUrl(itemId)}?download`}
          download
          className={buttonVariants({ variant: "ghost" })}
        >
          <Download />
          {/* The row is too narrow for this label on phones */}
          <span className="max-sm:sr-only">Download</span>
        </a>
      ) : (
        <Button
          variant="ghost"
          onClick={() => copyText && copyToClipboard(copyText)}
          disabled={!copyText}
        >
          <Copy />
          Copy
        </Button>
      )}
      <Button variant="ghost" onClick={onEdit} disabled={!onEdit}>
        <Pencil />
        Edit
      </Button>
      <DeleteItemDialog itemId={itemId} title={title} onDeleted={onDeleted} />
    </div>
  );
}
