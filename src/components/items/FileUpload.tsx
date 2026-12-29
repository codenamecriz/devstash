"use client";

import { useEffect, useId, useState } from "react";
import { File as FileIcon, Upload, X } from "lucide-react";
import { toast } from "sonner";

import type { UploadItemType } from "@/lib/constants/item-types";
import { formatFileSize, getUploadError, UPLOAD_RULES } from "@/lib/uploads";
import { cn } from "@/lib/utils";
import { ImagePreview } from "@/components/items/ImagePreview";
import { Button } from "@/components/ui/button";

const DRAGGING_CLASSES = "border-foreground/40 bg-muted";

interface FileUploadProps {
  type: UploadItemType;
  file: File | null;
  onChange: (file: File | null) => void;
  // Percentage while uploading, otherwise null
  progress: number | null;
  disabled?: boolean;
}

function hasFiles(dataTransfer: DataTransfer | null) {
  return dataTransfer?.types.includes("Files") ?? false;
}

// A file dropped outside the upload area would otherwise open in the browser and lose the form.
// The area itself has already called preventDefault by the time the event gets here.
function useIgnoreStrayFileDrops() {
  useEffect(() => {
    function ignore(event: DragEvent) {
      if (event.defaultPrevented || !hasFiles(event.dataTransfer)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "none";
    }
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);
}

// Picks a file by click or drag-and-drop, also to replace the current one; the parent uploads it
export function FileUpload({ type, file, onChange, progress, disabled }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false);
  useIgnoreStrayFileDrops();

  function handleSelect(selected: File | undefined) {
    if (!selected) return;
    const error = getUploadError(type, selected);
    if (error) {
      toast.error(error);
      return;
    }
    onChange(selected);
  }

  function handleDragOver(event: React.DragEvent) {
    if (disabled || !hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    setIsDragging(true);
  }

  function handleDragLeave(event: React.DragEvent) {
    // Also fires when moving onto a child element
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDragging(false);
  }

  function handleDrop(event: React.DragEvent) {
    setIsDragging(false);
    if (disabled || !hasFiles(event.dataTransfer)) return;
    event.preventDefault();
    handleSelect(event.dataTransfer.files[0]);
  }

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="grid min-w-0 gap-2"
    >
      <span className="text-sm leading-none font-medium capitalize">{type}</span>
      {file ? (
        <div
          className={cn(
            "min-w-0 space-y-3 rounded-lg border p-3 transition-colors",
            isDragging && DRAGGING_CLASSES,
          )}
        >
          {type === "image" && (
            <ImagePreview
              key={`${file.name}-${file.size}-${file.lastModified}`}
              source={file}
              alt={file.name}
            />
          )}
          <div className="flex items-center gap-3">
            {type === "file" && <FileIcon className="size-5 shrink-0 text-muted-foreground" />}
            <FileInfo name={file.name} size={file.size} />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Remove ${file.name}`}
              onClick={() => onChange(null)}
              disabled={disabled}
            >
              <X />
            </Button>
          </div>
          {progress !== null && <UploadProgress percent={progress} />}
        </div>
      ) : (
        <DropZone
          type={type}
          onSelect={handleSelect}
          isDragging={isDragging}
          disabled={disabled}
        />
      )}
    </div>
  );
}

interface DropZoneProps {
  type: UploadItemType;
  onSelect: (file: File | undefined) => void;
  isDragging: boolean;
  disabled?: boolean;
}

function DropZone({ type, onSelect, isDragging, disabled }: DropZoneProps) {
  const inputId = useId();
  const { maxSize, contentTypes } = UPLOAD_RULES[type];
  const extensions = Object.keys(contentTypes);

  return (
    <label
      htmlFor={inputId}
      className={cn(
        "relative flex cursor-pointer flex-col items-center gap-1.5 rounded-lg border border-dashed px-4 py-8 text-center transition-colors hover:bg-muted/50 has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-disabled:pointer-events-none has-disabled:opacity-50",
        isDragging && DRAGGING_CLASSES,
      )}
    >
      <input
        id={inputId}
        type="file"
        accept={extensions.join(",")}
        disabled={disabled}
        onChange={(event) => {
          onSelect(event.target.files?.[0]);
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

export function FileInfo({ name, size }: { name: string; size: number | null }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-sm break-all">{name}</p>
      {size !== null && <p className="text-xs text-muted-foreground">{formatFileSize(size)}</p>}
    </div>
  );
}

function UploadProgress({ percent }: { percent: number }) {
  return (
    <div className="space-y-1.5">
      <progress
        value={percent}
        max={100}
        aria-label="Upload progress"
        className="block h-1.5 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary [&::-webkit-progress-value]:transition-all"
      />
      <p className="text-xs text-muted-foreground">
        {percent < 100 ? `Uploading… ${percent}%` : "Finishing…"}
      </p>
    </div>
  );
}
