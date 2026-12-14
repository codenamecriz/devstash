import { FolderPlus, PanelLeft, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";

interface TopBarProps {
  onToggleSidebar: () => void;
}

export function TopBar({ onToggleSidebar }: TopBarProps) {
  return (
    <header className="flex h-13 shrink-0 items-center border-b">
      <div className="flex h-full w-14 shrink-0 items-center justify-center border-r">
        <Button variant="ghost" size="icon" aria-label="Toggle sidebar" onClick={onToggleSidebar}>
          <PanelLeft />
        </Button>
      </div>

      <div className="flex flex-1 items-center gap-4 px-4">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search items..."
            aria-label="Search items"
            className="h-9 border-transparent bg-muted/60 pr-12 pl-9 dark:bg-muted/60"
          />
          <Kbd className="absolute top-1/2 right-2 -translate-y-1/2 border bg-transparent">
            ⌘ K
          </Kbd>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" className="px-3">
            <FolderPlus />
            New Collection
          </Button>
          <Button className="px-3">
            <Plus />
            New Item
          </Button>
        </div>
      </div>
    </header>
  );
}
