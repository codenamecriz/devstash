"use client";

import { use, useTransition } from "react";
import Link from "next/link";
import { LogOut, Settings, User } from "lucide-react";

import { signOutUser } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/shared/UserAvatar";

export interface SidebarUserData {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface SidebarUserProps {
  user: Promise<SidebarUserData | null>;
}

export function SidebarUser({ user: userPromise }: SidebarUserProps) {
  const user = use(userPromise);
  const [signingOut, startSignOut] = useTransition();

  if (!user) return null;

  const displayName = user.name ?? user.email ?? "User";

  return (
    <div className="flex shrink-0 items-center gap-1 border-t p-3 collapsed:justify-center collapsed:px-0">
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Open user menu"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring data-popup-open:bg-sidebar-accent collapsed:flex-none"
        >
          <UserAvatar name={user.name} email={user.email} image={user.image} size="lg" />
          <span className="min-w-0 flex-1 collapsed:hidden">
            <span className="block truncate text-sm font-medium">{displayName}</span>
            {user.email && (
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            )}
          </span>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" className="min-w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="truncate">{displayName}</DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href="/profile" />}>
            <User />
            Profile
          </DropdownMenuItem>
          <DropdownMenuItem
            variant="destructive"
            disabled={signingOut}
            onClick={() => startSignOut(() => signOutUser())}
          >
            <LogOut />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Button variant="ghost" size="icon" aria-label="Settings" className="collapsed:hidden">
        <Settings />
      </Button>
    </div>
  );
}

export function SidebarUserSkeleton() {
  return (
    <div className="flex shrink-0 items-center gap-3 border-t p-4 collapsed:justify-center collapsed:px-0">
      <div className="size-10 shrink-0 animate-pulse rounded-full bg-muted" />
      <div className="grid flex-1 gap-1.5 collapsed:hidden">
        <div className="h-3.5 w-24 animate-pulse rounded bg-muted" />
        <div className="h-3 w-32 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}
