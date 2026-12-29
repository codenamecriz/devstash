import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import {
  CREATABLE_ITEM_TYPES,
  getItemTypeLabel,
  getItemTypeName,
  getItemTypeSlug,
  SYSTEM_ITEM_TYPE_ORDER,
} from "@/lib/constants/item-types";
import { CreateItemDialog } from "@/components/items/CreateItemDialog";
import { ItemsGrid, ItemsGridSkeleton } from "@/components/items/ItemsGrid";

export function generateStaticParams() {
  return SYSTEM_ITEM_TYPE_ORDER.map((name) => ({ type: getItemTypeSlug(name) }));
}

export async function generateMetadata({ params }: PageProps<"/items/[type]">): Promise<Metadata> {
  const typeName = getItemTypeName((await params).type);
  return typeName ? { title: `${getItemTypeLabel(typeName)} · DevStash` } : {};
}

export default function ItemsPage({ params }: PageProps<"/items/[type]">) {
  return (
    <div className="@container mx-auto max-w-6xl space-y-10">
      {/* params are read inside Suspense so navigating between types is instant */}
      <Suspense fallback={<ItemsPageSkeleton />}>
        {params.then(({ type }) => (
          <ItemsContent slug={type} />
        ))}
      </Suspense>
    </div>
  );
}

function ItemsContent({ slug }: { slug: string }) {
  const typeName = getItemTypeName(slug);
  if (!typeName) notFound();

  const label = getItemTypeLabel(typeName);
  // Undefined for files and images, which can't be created until uploads exist
  const creatableType = CREATABLE_ITEM_TYPES.find(({ name }) => name === typeName)?.name;

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">{label}</h1>
          <p className="mt-1 text-muted-foreground">All your saved {label.toLowerCase()}</p>
        </div>
        {creatableType && <CreateItemDialog forType={creatableType} />}
      </header>

      <Suspense fallback={<ItemsGridSkeleton />}>
        <ItemsGrid typeName={typeName} />
      </Suspense>
    </>
  );
}

function ItemsPageSkeleton() {
  return (
    <>
      <div className="h-16 w-48 animate-pulse rounded-md bg-muted" />
      <ItemsGridSkeleton />
    </>
  );
}
