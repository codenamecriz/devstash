import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getSidebarCollections } from "@/lib/db/collections";
import { getSystemItemTypes } from "@/lib/db/items";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  // Not awaited: the sidebar streams these in with use() inside Suspense
  const sidebarData = {
    itemTypes: getSystemItemTypes(),
    collections: getSidebarCollections(),
  };

  return <DashboardShell sidebarData={sidebarData}>{children}</DashboardShell>;
}
