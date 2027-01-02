"use client";

import { useActionState } from "react";

import { resendVerification, type ResendVerificationState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField, FormSuccess } from "@/components/shared/FormField";
import { useRateLimitToast } from "@/hooks/useRateLimitToast";

const INITIAL_STATE: ResendVerificationState = { success: false };

interface ResendVerificationFormProps {
  // When known (e.g. after a sign-in attempt) the email is sent without asking for it again
  email?: string;
}

export function ResendVerificationForm({ email }: ResendVerificationFormProps) {
  const [state, formAction, pending] = useActionState(resendVerification, INITIAL_STATE);
  useRateLimitToast(state);

  return (
    <form action={formAction} className="grid gap-3">
      <FormSuccess message={state.data?.message} />
      <FormError message={state.error} />
      {email ? (
        <input type="hidden" name="email" value={email} />
      ) : (
        <FormField
          name="email"
          type="email"
          label="Email"
          autoComplete="email"
          placeholder="you@example.com"
          required
        />
      )}
      <Button type="submit" variant="outline" className="w-full" disabled={pending}>
        {pending ? "Sending..." : "Resend verification email"}
      </Button>
    </form>
  );
}
