import { Suspense } from "react";

import type { SidebarCollections as SidebarCollectionsData } from "@/lib/db/collections";
import type { ItemTypeSummary } from "@/lib/db/items";
import { Logo } from "@/components/dashboard/Logo";
import {
  SidebarCollections,
  SidebarCollectionsSkeleton,
} from "@/components/dashboard/SidebarCollections";
import { SidebarTypes, SidebarTypesSkeleton } from "@/components/dashboard/SidebarTypes";
import {
  SidebarUser,
  SidebarUserSkeleton,
  type SidebarUserData,
} from "@/components/dashboard/SidebarUser";

export interface SidebarData {
  itemTypes: Promise<ItemTypeSummary[]>;
  collections: Promise<SidebarCollectionsData>;
  user: Promise<SidebarUserData | null>;
}

interface SidebarProps {
  data: SidebarData;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ data, collapsed = false, onNavigate }: SidebarProps) {
  return (
    <div
      data-collapsed={collapsed}
      className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground"
    >
      <div className="flex h-13 shrink-0 items-center px-4 collapsed:justify-center collapsed:px-0">
        <Logo />
      </div>
      <nav className="flex-1 divide-y overflow-x-hidden overflow-y-auto">
        <Suspense fallback={<SidebarTypesSkeleton />}>
          <SidebarTypes itemTypes={data.itemTypes} onNavigate={onNavigate} />
        </Suspense>
        <Suspense fallback={<SidebarCollectionsSkeleton />}>
          <SidebarCollections collections={data.collections} onNavigate={onNavigate} />
        </Suspense>
      </nav>
      <Suspense fallback={<SidebarUserSkeleton />}>
        <SidebarUser user={data.user} />
      </Suspense>
    </div>
  );
}
