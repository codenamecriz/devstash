"use client";

import { Plus } from "lucide-react";

import { isFileItemType } from "@/lib/constants/item-types";
import { useCreateItemForm } from "@/hooks/useCreateItemForm";
import { FileUpload } from "@/components/items/FileUpload";
import { ItemFormFields } from "@/components/items/ItemFormFields";
import { ItemTypeSelector, type CreatableItemType } from "@/components/items/ItemTypeSelector";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface CreateItemDialogProps {
  // Preselects the type and names it on the button; the type can still be changed in the dialog
  forType?: CreatableItemType;
}

export function CreateItemDialog({ forType }: CreateItemDialogProps) {
  const form = useCreateItemForm(forType ?? "snippet");
  const { type, isSaving } = form;

  return (
    <Dialog open={form.open} onOpenChange={form.handleOpenChange}>
      <DialogTrigger
        render={<Button variant={forType ? "outline" : "default"} className="px-3" />}
      >
        <Plus />
        <span className="capitalize">New {forType ?? "item"}</span>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New item</DialogTitle>
          <DialogDescription>Choose a type and fill in the details.</DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4">
            <fieldset disabled={isSaving} className="min-w-0 space-y-4">
              <ItemTypeSelector value={type} onChange={form.handleTypeChange} />
              {isFileItemType(type) && (
                <FileUpload
                  type={type}
                  file={form.file}
                  onChange={form.setFile}
                  progress={form.uploadProgress}
                  disabled={isSaving}
                />
              )}
              <ItemFormFields
                typeName={type}
                values={form.values}
                onChange={form.handleChange}
                urlRequired
                disabled={isSaving}
              />
            </fieldset>
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={isSaving} />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isSaving || !form.canSubmit}>
              {isSaving ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
