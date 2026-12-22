"use client";

import { useActionState, useState } from "react";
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
  // Controlled so React's automatic form reset doesn't clear the fields after a failed attempt
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        error={state.fieldErrors?.password}
        required
      />
      <FormField
        name="confirmPassword"
        type="password"
        label="Confirm new password"
        autoComplete="new-password"
        value={confirmPassword}
        onChange={(event) => setConfirmPassword(event.target.value)}
        error={state.fieldErrors?.confirmPassword}
        required
      />
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Updating..." : "Update password"}
      </Button>
    </form>
  );
}
