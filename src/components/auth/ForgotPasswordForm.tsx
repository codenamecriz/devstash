"use client";

import { useActionState } from "react";

import { requestPasswordReset, type RequestPasswordResetState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField, FormSuccess } from "@/components/shared/FormField";
import { useRateLimitToast } from "@/hooks/useRateLimitToast";

const INITIAL_STATE: RequestPasswordResetState = { success: false };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, INITIAL_STATE);
  useRateLimitToast(state);

  return (
    <form action={formAction} className="grid gap-4">
      <FormSuccess message={state.data?.message} />
      <FormError message={state.error} />
      <FormField
        name="email"
        type="email"
        label="Email"
        autoComplete="email"
        placeholder="you@example.com"
        required
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Sending..." : "Send reset link"}
      </Button>
    </form>
  );
}
