import { Folder, Star } from "lucide-react";

import { collections, type MockCollection } from "@/lib/mock-data";
import { Count } from "@/components/dashboard/SidebarTypes";
import { SidebarLink } from "@/components/dashboard/SidebarLink";
import { SidebarSection } from "@/components/dashboard/SidebarSection";

interface SidebarCollectionsProps {
  onNavigate?: () => void;
}

export function SidebarCollections({ onNavigate }: SidebarCollectionsProps) {
  const favorites = collections.filter((c) => c.isFavorite);
  // Mock data has no timestamps yet; non-favorites in list order stand in for "recent"
  const recent = collections.filter((c) => !c.isFavorite);

  return (
    <SidebarSection title="Collections" className="collapsed:hidden">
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
      <CollectionGroup label="Recent">
        {recent.map((c) => (
          <CollectionLink
            key={c.id}
            collection={c}
            trailing={<Count value={c.itemCount} />}
            onNavigate={onNavigate}
          />
        ))}
      </CollectionGroup>
    </SidebarSection>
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
  collection: MockCollection;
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
