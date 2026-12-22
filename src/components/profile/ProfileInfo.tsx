import { CalendarDays, Mail } from "lucide-react";

import type { Profile } from "@/lib/db/profile";
import { UserAvatar } from "@/components/shared/UserAvatar";

const JOINED_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

interface ProfileInfoProps {
  profile: Pick<Profile, "name" | "email" | "image" | "createdAt">;
}

export function ProfileInfo({ profile }: ProfileInfoProps) {
  const { name, email, image, createdAt } = profile;

  return (
    <section className="flex flex-col gap-6 rounded-xl border bg-card p-6 sm:flex-row sm:items-center">
      <UserAvatar
        name={name}
        email={email}
        image={image}
        className="size-20"
        fallbackClassName="text-2xl"
      />
      <div className="min-w-0 space-y-3">
        <div className="min-w-0">
          <h2 className="truncate text-xl font-semibold">{name ?? email}</h2>
          <p className="flex items-center gap-2 truncate text-sm text-muted-foreground">
            <Mail className="size-4 shrink-0" />
            {email}
          </p>
        </div>
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" />
          Joined{" "}
          <time dateTime={createdAt.toISOString()}>{JOINED_FORMAT.format(createdAt)}</time>
        </p>
      </div>
    </section>
  );
}
