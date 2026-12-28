"use client";

import { useId, useState } from "react";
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
import { FormField } from "@/components/auth/FormField";
import { ReadOnlySections } from "@/components/items/ItemDrawerSections";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface ItemDrawerEditFormProps {
  detail: ItemDetailJson;
  onCancel: () => void;
  onSaved: (detail: ItemDetailJson) => void;
}

function toFormValues({ title, description, content, language, url, tags }: ItemDetailJson) {
  return {
    title,
    description: description ?? "",
    content: content ?? "",
    language: language ?? "",
    url: url ?? "",
    tags: tags.join(", "),
  };
}

type FormValues = ReturnType<typeof toFormValues>;

export function ItemDrawerEditForm({ detail, onCancel, onSaved }: ItemDrawerEditFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(() => toFormValues(detail));
  const [isSaving, setIsSaving] = useState(false);

  const hasContent = CONTENT_ITEM_TYPES.includes(detail.type.name);
  const hasLanguage = LANGUAGE_ITEM_TYPES.includes(detail.type.name);
  const hasUrl = URL_ITEM_TYPES.includes(detail.type.name);

  function bind(name: keyof FormValues) {
    return {
      value: values[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { value } = event.target;
        setValues((current) => ({ ...current, [name]: value }));
      },
    };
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
          <FormField label="Title" required autoFocus {...bind("title")} />
          <TextareaField label="Description" {...bind("description")} />
          {hasContent && (
            <TextareaField
              label="Content"
              spellCheck={false}
              className="min-h-48 font-mono"
              {...bind("content")}
            />
          )}
          {hasLanguage && <FormField label="Language" {...bind("language")} />}
          {hasUrl && <FormField label="URL" inputMode="url" {...bind("url")} />}
          <FormField label="Tags" placeholder="react, hooks, auth" {...bind("tags")} />
        </fieldset>
        <ReadOnlySections detail={detail} />
      </div>
    </form>
  );
}

interface TextareaFieldProps extends Omit<React.ComponentProps<typeof Textarea>, "id"> {
  label: string;
}

function TextareaField({ label, ...textareaProps }: TextareaFieldProps) {
  const id = useId();

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Textarea id={id} {...textareaProps} />
    </div>
  );
}
