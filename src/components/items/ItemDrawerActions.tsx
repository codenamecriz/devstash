"use client";

import { Copy, Pencil, Pin, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface ItemDrawerActionsProps {
  isFavorite: boolean;
  isPinned: boolean;
  // Undefined while loading, null when the item has nothing to copy
  copyText?: string | null;
  // Undefined while the item is still loading
  onEdit?: () => void;
}

// Favorite, Pin and Delete are display only for now
export function ItemDrawerActions({
  isFavorite,
  isPinned,
  copyText,
  onEdit,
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
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete"
        className="ml-auto text-destructive hover:text-destructive"
      >
        <Trash2 />
      </Button>
    </div>
  );
}
