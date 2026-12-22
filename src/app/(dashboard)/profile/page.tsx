import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { auth } from "@/auth";
import { getProfile } from "@/lib/db/profile";
import { AccountActions } from "@/components/profile/AccountActions";
import { ProfileInfo } from "@/components/profile/ProfileInfo";
import { ProfileStats, ProfileStatsSkeleton } from "@/components/profile/ProfileStats";

export const metadata: Metadata = {
  title: "Profile · DevStash",
};

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-muted-foreground">Your account details and usage</p>
      </header>

      <Suspense fallback={<ProfileSkeleton />}>
        <ProfileContent />
      </Suspense>
    </div>
  );
}

async function ProfileContent() {
  // Request time only: Prisma calls crypto.getRandomValues(), which can't run during prerender
  await connection();

  // The proxy already guards /profile; this covers a session for a deleted user
  const session = await auth();
  if (!session?.user?.id) redirect("/sign-in?callbackUrl=/profile");

  const profile = await getProfile(session.user.id);
  if (!profile) redirect("/sign-in?callbackUrl=/profile");

  return (
    <>
      <ProfileInfo profile={profile} />
      <ProfileStats stats={profile.stats} />
      <AccountActions hasPassword={profile.hasPassword} />
    </>
  );
}

function ProfileSkeleton() {
  return (
    <>
      <div className="h-32 animate-pulse rounded-xl border bg-card" />
      <ProfileStatsSkeleton />
    </>
  );
}
