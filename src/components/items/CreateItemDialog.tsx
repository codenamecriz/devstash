"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { createItem } from "@/actions/items";
import { parseTags } from "@/lib/tags";
import { ItemFormFields, type ItemFormValues } from "@/components/items/ItemFormFields";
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

const EMPTY_VALUES: ItemFormValues = {
  title: "",
  description: "",
  content: "",
  language: "",
  url: "",
  tags: "",
};

interface CreateItemDialogProps {
  // Preselects the type and names it on the button; the type can still be changed in the dialog
  forType?: CreatableItemType;
}

export function CreateItemDialog({ forType }: CreateItemDialogProps) {
  const defaultType = forType ?? "snippet";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<CreatableItemType>(defaultType);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [isSaving, setIsSaving] = useState(false);

  const canSubmit = values.title.trim() && (type !== "link" || values.url.trim());

  function handleOpenChange(nextOpen: boolean) {
    // Keep the dialog up while the item is being created
    if (isSaving) return;
    if (nextOpen) {
      setType(defaultType);
      setValues(EMPTY_VALUES);
    }
    setOpen(nextOpen);
  }

  function handleChange(name: keyof ItemFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    try {
      // Values left in fields of another type are dropped by the action
      const result = await createItem({ type, ...values, tags: parseTags(values.tags) });
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success("Item created");
      setOpen(false);
      router.refresh();
    } catch {
      toast.error("Could not create this item. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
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
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="-mx-4 min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-4">
            <fieldset disabled={isSaving} className="min-w-0 space-y-4">
              <ItemTypeSelector value={type} onChange={setType} />
              <ItemFormFields
                typeName={type}
                values={values}
                onChange={handleChange}
                urlRequired
                disabled={isSaving}
              />
            </fieldset>
          </div>
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={isSaving} />}>
              Cancel
            </DialogClose>
            <Button type="submit" disabled={isSaving || !canSubmit}>
              {isSaving ? "Creating…" : "Create"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
