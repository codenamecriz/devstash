import { formatFileSize } from "@/lib/uploads";

export function FileInfo({ name, size }: { name: string; size: number | null }) {
  return (
    <div className="min-w-0 flex-1">
      <p className="text-sm break-all">{name}</p>
      {size !== null && <p className="text-xs text-muted-foreground">{formatFileSize(size)}</p>}
    </div>
  );
}
