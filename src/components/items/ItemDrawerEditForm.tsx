"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { updateItem } from "@/actions/items";
import {
  CONTENT_ITEM_TYPES,
  LANGUAGE_ITEM_TYPES,
  URL_ITEM_TYPES,
} from "@/lib/constants/item-types";
import { parseTags } from "@/lib/tags";
import type { ItemDetailJson } from "@/types/items";
import { ReadOnlySections } from "@/components/items/ItemDrawerSections";
import { ItemFormFields, type ItemFormValues } from "@/components/items/ItemFormFields";
import { Button } from "@/components/ui/button";

interface ItemDrawerEditFormProps {
  detail: ItemDetailJson;
  onCancel: () => void;
  onSaved: (detail: ItemDetailJson) => void;
}

function toFormValues({
  title,
  description,
  content,
  language,
  url,
  tags,
}: ItemDetailJson): ItemFormValues {
  return {
    title,
    description: description ?? "",
    content: content ?? "",
    language: language ?? "",
    url: url ?? "",
    tags: tags.join(", "),
  };
}

export function ItemDrawerEditForm({ detail, onCancel, onSaved }: ItemDrawerEditFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(() => toFormValues(detail));
  const [isSaving, setIsSaving] = useState(false);

  const hasContent = CONTENT_ITEM_TYPES.includes(detail.type.name);
  const hasLanguage = LANGUAGE_ITEM_TYPES.includes(detail.type.name);
  const hasUrl = URL_ITEM_TYPES.includes(detail.type.name);

  function handleChange(name: keyof ItemFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const result = await updateItem(detail.id, {
        title: values.title,
        description: values.description,
        tags: parseTags(values.tags),
        // Fields the type doesn't have are left out, so they stay unchanged
        ...(hasContent && { content: values.content }),
        ...(hasLanguage && { language: values.language }),
        ...(hasUrl && { url: values.url }),
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      const { createdAt, updatedAt, ...item } = result.data;
      toast.success("Item updated");
      onSaved({
        ...item,
        createdAt: createdAt.toISOString(),
        updatedAt: updatedAt.toISOString(),
      });
      router.refresh();
    } catch {
      toast.error("Could not save this item. Please try again.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 border-b px-4 pb-3 sm:px-6">
        <Button type="submit" disabled={isSaving || !values.title.trim()}>
          {isSaving ? "Saving…" : "Save"}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
        <fieldset disabled={isSaving} className="min-w-0 space-y-6">
          <ItemFormFields
            typeName={detail.type.name}
            values={values}
            onChange={handleChange}
            disabled={isSaving}
          />
        </fieldset>
        <ReadOnlySections detail={detail} />
      </div>
    </form>
  );
}
