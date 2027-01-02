import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { AuthFormSkeleton } from "@/components/auth/AuthFormSkeleton";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getResetTokenStatus } from "@/lib/password-reset";
import { tokenSchema } from "@/lib/validations/auth";

export const metadata: Metadata = {
  title: "Reset password · DevStash",
  // The URL carries the reset token, so never send it to other sites in the Referer header
  referrer: "no-referrer",
};

const FAILURE_COPY = {
  expired: {
    title: "Link expired",
    description: "This reset link has expired. Request a new one to choose a password.",
  },
  invalid: {
    title: "Invalid link",
    description: "This reset link is invalid or has already been used. Request a new one.",
  },
} as const;

async function ResetPasswordContent({
  searchParams,
}: Pick<PageProps<"/reset-password">, "searchParams">) {
  const { token } = await searchParams;
  const parsed = tokenSchema.safeParse(token);
  const status = parsed.success ? await getResetTokenStatus(parsed.data) : "invalid";

  if (parsed.success && status === "valid") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Choose a new password</CardTitle>
          <CardDescription>Enter a new password for your account.</CardDescription>
        </CardHeader>
        <CardContent>
          <ResetPasswordForm token={parsed.data} />
        </CardContent>
      </Card>
    );
  }

  const copy = status === "expired" ? FAILURE_COPY.expired : FAILURE_COPY.invalid;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{copy.title}</CardTitle>
        <CardDescription>{copy.description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Link href="/forgot-password" className={buttonVariants({ className: "w-full" })}>
          Request a new link
        </Link>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <Link href="/sign-in" className="font-medium text-foreground hover:underline">
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={2} />}>
      <ResetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}
