import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";

import { AuthFormSkeleton } from "@/components/auth/AuthFormSkeleton";
import { SignInForm } from "@/components/auth/SignInForm";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sign in · DevStash",
};

export default function SignInPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>Welcome back to your developer knowledge hub.</CardDescription>
      </CardHeader>
      <CardContent>
        {/* The form reads callbackUrl and error from the URL */}
        <Suspense fallback={<AuthFormSkeleton fields={2} />}>
          <SignInForm />
        </Suspense>
      </CardContent>
      <CardFooter className="justify-center text-sm text-muted-foreground">
        Don&apos;t have an account?&nbsp;
        <Link href="/register" className="font-medium text-foreground hover:underline">
          Register
        </Link>
      </CardFooter>
    </Card>
  );
}
