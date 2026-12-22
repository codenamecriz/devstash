"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

import { signInWithCredentials, signInWithGitHub, type SignInState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/auth/FormField";
import { GitHubIcon } from "@/components/auth/GitHubIcon";
import { ResendVerificationForm } from "@/components/auth/ResendVerificationForm";
import { useRateLimitToast } from "@/hooks/useRateLimitToast";
import { useSubmitWithoutReset } from "@/hooks/useSubmitWithoutReset";

const INITIAL_STATE: SignInState = { success: false };

// Errors NextAuth adds to the sign-in URL (e.g. after a failed OAuth sign-in)
const URL_ERROR_MESSAGES: Record<string, string> = {
  OAuthAccountNotLinked: "This email is already registered with a different sign-in method.",
  CredentialsSignin: "Invalid email or password",
};

function getStatusMessage(searchParams: URLSearchParams) {
  const registered = searchParams.get("registered");
  if (searchParams.get("deleted") === "1") return "Your account has been deleted.";
  if (searchParams.get("reset") === "1") return "Password updated. You can now sign in.";
  if (registered === "verify") return "Account created. Check your email to verify your account.";
  if (registered) return "Account created. You can now sign in.";
  return undefined;
}

export function SignInForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "";
  const urlError = searchParams.get("error");

  const [state, formAction, pending] = useActionState(signInWithCredentials, INITIAL_STATE);
  useRateLimitToast(state);
  const handleSubmit = useSubmitWithoutReset(formAction);
  // Controlled, and submitted without React's form reset, so the password stays after a
  // failed attempt (the password is never sent back from the server)
  const [password, setPassword] = useState("");
  const error =
    state.error ??
    (urlError ? (URL_ERROR_MESSAGES[urlError] ?? "Sign in failed. Please try again.") : undefined);
  const statusMessage = getStatusMessage(searchParams);

  return (
    <div className="grid gap-4">
      {statusMessage && !error && (
        <p role="status" className="rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
          {statusMessage}
        </p>
      )}
      <FormError message={error} />
      {/* Keyed by email so a different address starts with a fresh resend state */}
      {state.unverified && <ResendVerificationForm key={state.email} email={state.email} />}

      <form action={signInWithGitHub}>
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <Button type="submit" variant="outline" className="w-full">
          <GitHubIcon className="size-4" />
          Sign in with GitHub
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        or continue with email
        <span className="h-px flex-1 bg-border" />
      </div>

      <form action={formAction} onSubmit={handleSubmit} className="grid gap-4">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        <FormField
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={state.email}
          required
        />
        <FormField
          name="password"
          type="password"
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          labelAction={
            <Link
              href="/forgot-password"
              className="text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              Forgot password?
            </Link>
          }
        />
        <Button type="submit" className="w-full" disabled={pending}>
          {pending ? "Signing in..." : "Sign in"}
        </Button>
      </form>
    </div>
  );
}
