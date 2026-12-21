import { auth } from "@/auth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getSidebarCollections } from "@/lib/db/collections";
import { getSystemItemTypes } from "@/lib/db/items";

async function getSessionUser() {
  const session = await auth();
  if (!session?.user) return null;
  const { name, email, image } = session.user;
  return { name, email, image };
}

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  // Not awaited: the sidebar streams these in with use() inside Suspense
  const sidebarData = {
    itemTypes: getSystemItemTypes(),
    collections: getSidebarCollections(),
    user: getSessionUser(),
  };

  return <DashboardShell sidebarData={sidebarData}>{children}</DashboardShell>;
}
