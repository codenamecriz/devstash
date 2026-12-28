import { connection } from "next/server";

import { auth } from "@/auth";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ItemDrawerProvider } from "@/components/items/ItemDrawerProvider";
import { getSidebarCollections } from "@/lib/db/collections";
import { getSystemItemTypes } from "@/lib/db/items";

export default function DashboardLayout({
  children,
}: LayoutProps<"/">) {
  // Request time only: Prisma calls crypto.getRandomValues(), which can't run during prerender
  const user = connection()
    .then(() => auth())
    .then((session) => session?.user);

  // Not awaited: the sidebar streams these in with use() inside Suspense.
  // Empty without a session; the page itself redirects to sign-in.
  const sidebarData = {
    itemTypes: user.then((u) => (u?.id ? getSystemItemTypes(u.id) : [])),
    collections: user.then((u) =>
      u?.id ? getSidebarCollections(u.id) : { favorites: [], recent: [] },
    ),
    user: user.then((u) => (u ? { name: u.name, email: u.email, image: u.image } : null)),
  };

  return (
    <DashboardShell sidebarData={sidebarData}>
      <ItemDrawerProvider>{children}</ItemDrawerProvider>
    </DashboardShell>
  );
}
