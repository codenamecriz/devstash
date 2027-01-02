"use client";

import { useId } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";

import type { UploadItemType } from "@/lib/constants/item-types";
import { formatFileSize, getUploadError, UPLOAD_RULES } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import { useFileDrop } from "@/hooks/useFileDrop";
import { SelectedFile } from "@/components/items/SelectedFile";

interface FileUploadProps {
  type: UploadItemType;
  file: File | null;
  onChange: (file: File | null) => void;
  // Percentage while uploading, otherwise null
  progress: number | null;
  disabled?: boolean;
}

// Picks a file by click or drag-and-drop, also to replace the current one; the parent uploads it
export function FileUpload({ type, file, onChange, progress, disabled }: FileUploadProps) {
  const { isDragging, dropProps } = useFileDrop({ onDrop: handleSelect, disabled });
  const draggingClassName = isDragging ? "border-foreground/40 bg-muted" : undefined;

  function handleSelect(selected: File) {
    const error = getUploadError(type, selected);
    if (error) {
      toast.error(error);
      return;
    }
    onChange(selected);
  }

  return (
    <div {...dropProps} className="grid min-w-0 gap-2">
      <span className="text-sm leading-none font-medium capitalize">{type}</span>
      {file ? (
        <SelectedFile
          type={type}
          file={file}
          onRemove={() => onChange(null)}
          progress={progress}
          disabled={disabled}
          className={draggingClassName}
        />
      ) : (
        <DropZone
          type={type}
          onSelect={handleSelect}
          disabled={disabled}
          className={draggingClassName}
        />
      )}
    </div>
  );
}

interface DropZoneProps {
  type: UploadItemType;
  onSelect: (file: File) => void;
  disabled?: boolean;
  className?: string;
}

function DropZone({ type, onSelect, disabled, className }: DropZoneProps) {
  const inputId = useId();
  const { maxSize, contentTypes } = UPLOAD_RULES[type];
  const extensions = Object.keys(contentTypes);

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "relative flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed px-4 py-8 text-center transition-colors hover:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:pointer-events-none has-disabled:opacity-50",
        className,
      )}
    >
      <input
        id={inputId}
        type="file"
        accept={extensions.join(",")}
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
          // Lets the same file be picked again after it was rejected
          event.target.value = "";
        }}
        className="sr-only"
      />
      <Upload className="size-5 text-muted-foreground" />
      <span className="text-sm">Drop {type === "image" ? "an image" : "a file"} here or click to browse</span>
      <span className="text-xs text-muted-foreground">
        {extensions.map((extension) => extension.slice(1).toUpperCase()).join(", ")} up to{" "}
        {formatFileSize(maxSize)}
      </span>
    </label>
  );
}
