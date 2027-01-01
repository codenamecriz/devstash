import { createElement } from "react";
import { Download } from "lucide-react";

import type { ItemSummary } from "@/lib/db/items";
import { getItemFileUrl } from "@/lib/constants/item-types";
import { getFileIcon } from "@/lib/file-icons";
import { formatFileSize } from "@/lib/uploads";
import { ItemDrawerTrigger } from "@/components/items/ItemDrawerTrigger";
import { ItemDate, ItemMarkers } from "@/components/items/ItemParts";
import { buttonVariants } from "@/components/ui/button";

interface FileRowProps {
  item: ItemSummary;
}

// One row of the files list; the list around it draws the border
export function FileRow({ item }: FileRowProps) {
  const fileName = item.fileName ?? item.title;

  return (
    <article className="relative flex items-center gap-3 px-4 py-3 transition-colors duration-200 hover:bg-accent/40">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-file/10">
        {createElement(getFileIcon(fileName), { className: "size-4 text-file" })}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1 @xl:flex-row @xl:items-center @xl:gap-4">
        <div className="min-w-0 @xl:flex-1">
          <div className="flex items-center gap-2">
            <h2 className="min-w-0 text-sm font-medium">
              <ItemDrawerTrigger item={item} label={fileName} />
            </h2>
            <ItemMarkers isPinned={item.isPinned} isFavorite={item.isFavorite} />
          </div>
          {item.title !== fileName && (
            <p className="truncate text-xs text-muted-foreground">{item.title}</p>
          )}
        </div>

        <span className="text-xs text-muted-foreground @xl:w-20 @xl:text-right">
          {item.fileSize !== null && formatFileSize(item.fileSize)}
        </span>
        <div className="flex @xl:w-14 @xl:justify-end">
          <ItemDate date={item.createdAt} />
        </div>
      </div>

      {/* Positioned, so it sits above the trigger that covers the row */}
      <a
        href={`${getItemFileUrl(item.id)}?download`}
        download
        aria-label={`Download ${fileName}`}
        className={buttonVariants({ variant: "ghost", size: "icon", className: "relative" })}
      >
        <Download />
      </a>
    </article>
  );
}
