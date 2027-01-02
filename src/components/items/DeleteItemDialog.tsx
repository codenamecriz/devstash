"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";

import { deleteItem } from "@/actions/items";
import { useItemMutation } from "@/hooks/useItemMutation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

interface DeleteItemDialogProps {
  itemId: string;
  title: string;
  onDeleted: () => void;
}

export function DeleteItemDialog({ itemId, title, onDeleted }: DeleteItemDialogProps) {
  const [open, setOpen] = useState(false);
  const { isPending: isDeleting, mutate } = useItemMutation();

  function handleOpenChange(nextOpen: boolean) {
    // Keep the dialog up while the delete runs
    if (!isDeleting) setOpen(nextOpen);
  }

  function handleDelete() {
    return mutate({
      action: () => deleteItem(itemId),
      successMessage: "Item deleted",
      errorMessage: "Could not delete this item. Please try again.",
      onSuccess: () => {
        setOpen(false);
        onDeleted();
      },
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Delete"
            className="ml-auto text-destructive hover:text-destructive"
          />
        }
      >
        <Trash2 />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogDescription className="min-w-0 max-w-full wrap-break-word">
            This permanently deletes{" "}
            <strong className="font-medium text-foreground">{title}</strong>. It can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
