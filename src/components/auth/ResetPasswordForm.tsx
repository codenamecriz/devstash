"use client";

import { useActionState } from "react";
import Link from "next/link";

import { resetPassword, type ResetPasswordState } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError, FormField } from "@/components/auth/FormField";

const INITIAL_STATE: ResetPasswordState = { success: false };

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction, pending] = useActionState(resetPassword, INITIAL_STATE);

  return (
    <form action={formAction} className="grid gap-4">
      <FormError message={state.error} />
      {state.tokenInvalid && (
        <Link href="/forgot-password" className="text-sm font-medium hover:underline">
          Request a new reset link
        </Link>
      )}
      <input type="hidden" name="token" value={token} />
      <FormField
        name="password"
        type="password"
        label="New password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        required
      />
      <FormField
        name="confirmPassword"
        type="password"
        label="Confirm new password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
        required
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Updating..." : "Update password"}
      </Button>
    </form>
  );
}
