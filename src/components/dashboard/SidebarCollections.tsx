"use client";

import { use } from "react";
import Link from "next/link";
import { Folder, Star } from "lucide-react";

import { cn } from "@/lib/utils";
import type { CollectionSummary, SidebarCollections as SidebarCollectionsData } from "@/lib/db/collections";
import { getItemTypeSlug, ITEM_TYPE_DOT_COLORS } from "@/lib/constants/item-types";
import { SidebarLink } from "@/components/dashboard/SidebarLink";
import { SidebarSection } from "@/components/dashboard/SidebarSection";

interface SidebarCollectionsProps {
  collections: Promise<SidebarCollectionsData>;
  onNavigate?: () => void;
}

export function SidebarCollections({ collections, onNavigate }: SidebarCollectionsProps) {
  const { favorites, recent } = use(collections);

  return (
    <SidebarSection title="Collections" className="collapsed:hidden">
      {favorites.length > 0 && (
        <CollectionGroup label="Favorites">
          {favorites.map((c) => (
            <CollectionLink
              key={c.id}
              collection={c}
              trailing={<Star className="size-3.5 fill-yellow-400 text-yellow-400" />}
              onNavigate={onNavigate}
            />
          ))}
        </CollectionGroup>
      )}
      {recent.length > 0 && (
        <CollectionGroup label="Recent">
          {recent.map((c) => (
            <CollectionLink
              key={c.id}
              collection={c}
              trailing={<TypeDot collection={c} />}
              onNavigate={onNavigate}
            />
          ))}
        </CollectionGroup>
      )}
      <Link
        href="/collections"
        onClick={onNavigate}
        className="mt-2 block px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        View all collections
      </Link>
    </SidebarSection>
  );
}

export function SidebarCollectionsSkeleton() {
  return (
    <SidebarSection title="Collections" className="collapsed:hidden">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-1.5">
          <div className="size-4 animate-pulse rounded bg-muted" />
          <div className="h-3.5 flex-1 animate-pulse rounded bg-muted" />
        </div>
      ))}
    </SidebarSection>
  );
}

// Colored circle for the collection's most-used item type
function TypeDot({ collection }: { collection: CollectionSummary }) {
  const primary = collection.types[0];
  if (!primary) return null;

  return (
    <span
      role="img"
      aria-label={primary.name}
      className={cn("size-2 rounded-full", ITEM_TYPE_DOT_COLORS[getItemTypeSlug(primary.name)])}
    />
  );
}

function CollectionGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-2 first:mt-0 collapsed:mt-0">
      <p className="px-2 py-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase collapsed:hidden">
        {label}
      </p>
      {children}
    </div>
  );
}

interface CollectionLinkProps {
  collection: CollectionSummary;
  trailing: React.ReactNode;
  onNavigate?: () => void;
}

function CollectionLink({ collection, trailing, onNavigate }: CollectionLinkProps) {
  return (
    <SidebarLink
      href={`/collections/${collection.id}`}
      icon={<Folder className="size-4 text-muted-foreground" />}
      label={collection.name}
      trailing={trailing}
      onNavigate={onNavigate}
    />
  );
}
