import { Clock, Pin } from "lucide-react";
import { connection } from "next/server";

import { getPinnedItems, getRecentItems } from "@/lib/db/items";
import { ItemRow } from "@/components/dashboard/ItemRow";

export async function DashboardItems() {
  // Request time only: Prisma calls crypto.getRandomValues(), which can't run during prerender
  await connection();
  const [pinnedItems, recentItems] = await Promise.all([getPinnedItems(), getRecentItems()]);

  return (
    <>
      {pinnedItems.length > 0 && (
        <ItemSection title="Pinned" icon={<Pin className="size-4" />}>
          {pinnedItems.map((item) => (
            <ItemRow key={item.id} item={item} />
          ))}
        </ItemSection>
      )}

      <ItemSection title="Recent Items" icon={<Clock className="size-4" />}>
        {recentItems.length > 0 ? (
          recentItems.map((item) => <ItemRow key={item.id} item={item} />)
        ) : (
          <p className="text-sm text-muted-foreground">No items yet.</p>
        )}
      </ItemSection>
    </>
  );
}

export function DashboardItemsSkeleton() {
  return (
    <ItemSection title="Recent Items" icon={<Clock className="size-4" />}>
      {Array.from({ length: 5 }, (_, i) => (
        <div key={i} className="h-21 animate-pulse rounded-xl border bg-card" />
      ))}
    </ItemSection>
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
