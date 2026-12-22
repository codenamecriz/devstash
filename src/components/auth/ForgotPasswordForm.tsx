"use client";

import { useActionState } from "react";

import { requestPasswordReset, type RequestPasswordResetState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/auth/FormField";
import { useRateLimitToast } from "@/hooks/useRateLimitToast";

const INITIAL_STATE: RequestPasswordResetState = { success: false };

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, INITIAL_STATE);
  useRateLimitToast(state);

  return (
    <form action={formAction} className="grid gap-4">
      {state.success && state.data && (
        <p role="status" className="rounded-md bg-emerald-500/10 px-3 py-2 text-sm text-emerald-400">
          {state.data.message}
        </p>
      )}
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
