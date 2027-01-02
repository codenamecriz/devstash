import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { AuthFormSkeleton } from "@/components/auth/AuthFormSkeleton";
import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Verify email · DevStash",
};

const FAILURE_COPY = {
  expired: {
    title: "Link expired",
    description: "This verification link has expired. Enter your email to get a new one.",
  },
  invalid: {
    title: "Invalid link",
    description:
      "This verification link is invalid or has already been used. Enter your email to get a new one.",
  },
} as const;

async function VerifyEmailResult({ searchParams }: Pick<PageProps<"/verify-email">, "searchParams">) {
  const { status } = await searchParams;

  if (status === "verified") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Email verified</CardTitle>
          <CardDescription>Your email is verified. You can now sign in.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href="/sign-in" className={buttonVariants({ className: "w-full" })}>
            Sign in
          </Link>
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
        <ResendVerificationForm />
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        <Link href="/sign-in" className="font-medium text-foreground hover:underline">
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function VerifyEmailPage({ searchParams }: PageProps<"/verify-email">) {
  return (
    <Suspense fallback={<AuthFormSkeleton fields={1} />}>
      <VerifyEmailResult searchParams={searchParams} />
    </Suspense>
  );
}
