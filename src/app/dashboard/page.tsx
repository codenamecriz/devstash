import { Suspense } from "react";
import Link from "next/link";
import { Clock, Pin } from "lucide-react";

import { items } from "@/lib/mock-data";
import { ItemRow } from "@/components/dashboard/ItemRow";
import {
  RecentCollections,
  RecentCollectionsSkeleton,
} from "@/components/dashboard/RecentCollections";
import { StatsCards, StatsCardsSkeleton } from "@/components/dashboard/StatsCards";

const RECENT_ITEMS_LIMIT = 10;

export default function DashboardPage() {
  const pinnedItems = items.filter((i) => i.isPinned);
  const recentItems = [...items]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, RECENT_ITEMS_LIMIT);

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">Your developer knowledge hub</p>
      </header>

      <Suspense fallback={<StatsCardsSkeleton />}>
        <StatsCards />
      </Suspense>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Collections</h2>
          <Link
            href="/collections"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            View all
          </Link>
        </div>
        <Suspense fallback={<RecentCollectionsSkeleton />}>
          <RecentCollections />
        </Suspense>
      </section>

      {pinnedItems.length > 0 && (
        <ItemSection title="Pinned" icon={<Pin className="size-4" />}>
          {pinnedItems.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </ItemSection>
      )}

      <ItemSection title="Recent Items" icon={<Clock className="size-4" />}>
        {recentItems.map((item) => (
          <ItemRow key={item.id} item={item} />
        ))}
      </ItemSection>
    </div>
  );
}

interface ItemSectionProps {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

function ItemSection({ title, icon, children }: ItemSectionProps) {
  return (
    <section>
      <h2 className="mb-4 flex items-center gap-2 text-muted-foreground">
        {icon}
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
