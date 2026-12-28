import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";

// The signed-in user's id for server components; must run inside <Suspense>.
// The proxy already guards these pages (and keeps the callbackUrl), so the redirect is a fallback.
export async function requireUserId(): Promise<string> {
  // Request time only: the queries that follow use Prisma, which can't run during prerender
  await connection();

  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in");
  return session.user.id;
}
