"use client";

import { Copy, Pencil, Pin, Star } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { DeleteItemDialog } from "@/components/items/DeleteItemDialog";
import { Button } from "@/components/ui/button";

interface ItemDrawerActionsProps {
  itemId: string;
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
  title,
  isFavorite,
  isPinned,
  copyText,
  onEdit,
  onDeleted,
}: ItemDrawerActionsProps) {
  async function handleCopy() {
    if (!copyText) return;
    try {
      await navigator.clipboard.writeText(copyText);
      toast.success("Copied to clipboard");
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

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
      <Button variant="ghost" onClick={handleCopy} disabled={!copyText}>
        <Copy />
        Copy
      </Button>
      <Button variant="ghost" onClick={onEdit} disabled={!onEdit}>
        <Pencil />
        Edit
      </Button>
      <DeleteItemDialog itemId={itemId} title={title} onDeleted={onDeleted} />
    </div>
  );
}
