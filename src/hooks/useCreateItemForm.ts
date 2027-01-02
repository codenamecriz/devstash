import { useState } from "react";

import { createItem, type CreateItemResult } from "@/actions/items";
import { isFileItemType } from "@/lib/constants/item-types";
import { parseTags } from "@/lib/tags";
import { uploadFile } from "@/lib/upload-file";
import { useItemMutation } from "@/hooks/useItemMutation";
import type { ItemFormValues } from "@/components/items/ItemFormFields";
import type { CreatableItemType } from "@/components/items/ItemTypeSelector";

const EMPTY_VALUES: ItemFormValues = {
  title: "",
  description: "",
  content: "",
  language: "",
  url: "",
  tags: "",
};

interface NewItem {
  type: CreatableItemType;
  values: ItemFormValues;
  file: File | null;
}

// The file is only uploaded on submit, so closing the dialog leaves nothing behind in R2
async function submitItem(
  { type, values, file }: NewItem,
  onProgress: (percent: number) => void,
): Promise<CreateItemResult> {
  // Values left in fields of another type are dropped by the action
  const fields = { ...values, tags: parseTags(values.tags) };
  if (!isFileItemType(type)) return createItem({ type, ...fields });
  if (!file) return { success: false, error: "Choose a file to upload" };

  onProgress(0);
  const upload = await uploadFile(type, file, onProgress);
  return upload.success ? createItem({ type, ...fields, fileKey: upload.data.key }) : upload;
}

// State of the New Item dialog, which starts empty with the default type each time it opens
export function useCreateItemForm(defaultType: CreatableItemType) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState(defaultType);
  const [values, setValues] = useState(EMPTY_VALUES);
  const [file, setFile] = useState<File | null>(null);
  // Percentage while the file uploads, otherwise null
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const { isPending: isSaving, mutate } = useItemMutation();

  const canSubmit = Boolean(
    values.title.trim() &&
      (type !== "link" || values.url.trim()) &&
      (!isFileItemType(type) || file),
  );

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

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    await mutate({
      action: () => submitItem({ type, values, file }, setUploadProgress),
      successMessage: "Item created",
      errorMessage: "Could not create this item. Please try again.",
      onSuccess: () => setOpen(false),
    });
    setUploadProgress(null);
  }

  return {
    open,
    type,
    values,
    file,
    uploadProgress,
    isSaving,
    canSubmit,
    setFile,
    handleOpenChange,
    handleChange,
    handleTypeChange,
    handleSubmit,
  };
}
