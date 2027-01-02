import { File as FileIcon, X } from "lucide-react";

import type { UploadItemType } from "@/lib/constants/item-types";
import { cn } from "@/lib/utils";
import { FileInfo } from "@/components/items/FileInfo";
import { ImagePreview } from "@/components/items/ImagePreview";
import { Button } from "@/components/ui/button";

interface SelectedFileProps {
  type: UploadItemType;
  file: File;
  onRemove: () => void;
  // Percentage while uploading, otherwise null
  progress: number | null;
  disabled?: boolean;
  className?: string;
}

// The picked file, with a preview for images and the progress once it uploads
export function SelectedFile({
  type,
  file,
  onRemove,
  progress,
  disabled,
  className,
}: SelectedFileProps) {
  return (
    <div className={cn("min-w-0 space-y-3 rounded-lg border p-3 transition-colors", className)}>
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
          onClick={onRemove}
          disabled={disabled}
        >
          <X />
        </Button>
      </div>
      {progress !== null && <UploadProgress percent={progress} />}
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
