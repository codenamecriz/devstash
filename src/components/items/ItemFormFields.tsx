import { useId } from "react";

import {
  CONTENT_ITEM_TYPES,
  LANGUAGE_ITEM_TYPES,
  URL_ITEM_TYPES,
} from "@/lib/constants/item-types";
import { FormField } from "@/components/auth/FormField";
import { CodeEditor } from "@/components/items/CodeEditor";
import { MarkdownEditor } from "@/components/items/MarkdownEditor";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface ItemFormValues {
  title: string;
  description: string;
  content: string;
  language: string;
  url: string;
  // Comma-separated
  tags: string;
}

interface ItemFormFieldsProps {
  typeName: string;
  values: ItemFormValues;
  onChange: (name: keyof ItemFormValues, value: string) => void;
  urlRequired?: boolean;
  // The content editors need to be told; Monaco ignores a disabled fieldset
  disabled?: boolean;
}

// The editable fields of an item type, shared by the create dialog and the drawer's edit form
export function ItemFormFields({
  typeName,
  values,
  onChange,
  urlRequired,
  disabled,
}: ItemFormFieldsProps) {
  function bind(name: keyof ItemFormValues) {
    return {
      value: values[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
        onChange(name, event.target.value),
    };
  }

  const contentId = useId();
  const isCode = LANGUAGE_ITEM_TYPES.includes(typeName);

  return (
    <>
      <FormField label="Title" required autoFocus {...bind("title")} />
      <TextareaField label="Description" {...bind("description")} />
      {isCode && (
        <div className="grid min-w-0 gap-2">
          <span className="text-sm leading-none font-medium">Content</span>
          <CodeEditor
            value={values.content}
            language={values.language}
            onChange={(content) => onChange("content", content)}
            disabled={disabled}
          />
        </div>
      )}
      {CONTENT_ITEM_TYPES.includes(typeName) && !isCode && (
        <div className="grid min-w-0 gap-2">
          <Label htmlFor={contentId}>Content</Label>
          <MarkdownEditor
            id={contentId}
            value={values.content}
            onChange={(content) => onChange("content", content)}
            disabled={disabled}
          />
        </div>
      )}
      {isCode && <FormField label="Language" {...bind("language")} />}
      {URL_ITEM_TYPES.includes(typeName) && (
        <FormField label="URL" inputMode="url" required={urlRequired} {...bind("url")} />
      )}
      <FormField label="Tags" placeholder="react, hooks, auth" {...bind("tags")} />
    </>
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
