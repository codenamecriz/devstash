"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { createItem } from "@/actions/items";
import { isFileItemType, type UploadItemType } from "@/lib/constants/item-types";
import { parseTags } from "@/lib/tags";
import { uploadFile } from "@/lib/upload-file";
import type { UploadResponse } from "@/types/items";
import { FileUpload } from "@/components/items/FileUpload";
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
  const [file, setFile] = useState<File | null>(null);
  // Percentage while the file uploads, otherwise null
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const canSubmit =
    values.title.trim() &&
    (type !== "link" || values.url.trim()) &&
    (!isFileItemType(type) || file);

  function handleOpenChange(nextOpen: boolean) {
    // Keep the dialog up while the item is being created
    if (isSaving) return;
    if (nextOpen) {
      setType(defaultType);
      setValues(EMPTY_VALUES);
      setFile(null);
    }
    setOpen(nextOpen);
  }

  function handleChange(name: keyof ItemFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function handleTypeChange(nextType: CreatableItemType) {
    setType(nextType);
    // Files and images allow different extensions
    setFile(null);
  }

  // The file is only uploaded on submit, so closing the dialog leaves nothing behind in R2
  async function submitItem() {
    // Values left in fields of another type are dropped by the action
    const fields = { ...values, tags: parseTags(values.tags) };
    if (!isFileItemType(type)) return createItem({ type, ...fields });

    const upload = await uploadSelectedFile(type);
    return upload.success ? createItem({ type, ...fields, fileKey: upload.data.key }) : upload;
  }

  async function uploadSelectedFile(uploadType: UploadItemType): Promise<UploadResponse> {
    if (!file) return { success: false, error: "Choose a file to upload" };
    setUploadProgress(0);
    return uploadFile(uploadType, file, setUploadProgress);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const result = await submitItem();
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
      setUploadProgress(null);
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
              <ItemTypeSelector value={type} onChange={handleTypeChange} />
              {isFileItemType(type) && (
                <FileUpload
                  type={type}
                  file={file}
                  onChange={setFile}
                  progress={uploadProgress}
                  disabled={isSaving}
                />
              )}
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
