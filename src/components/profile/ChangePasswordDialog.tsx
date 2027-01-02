"use client";

import { useActionState, useState } from "react";
import { KeyRound } from "lucide-react";

import {
  changePassword,
  type ChangePasswordField,
  type ChangePasswordState,
} from "@/actions/profile";
import { FormError, FormField } from "@/components/shared/FormField";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRateLimitToast } from "@/hooks/useRateLimitToast";
import { useSubmitWithoutReset } from "@/hooks/useSubmitWithoutReset";

const INITIAL_STATE: ChangePasswordState = { success: false };

export function ChangePasswordDialog() {
  const [open, setOpen] = useState(false);
  // Bumped on every open so the form (and its errors) starts fresh
  const [formKey, setFormKey] = useState(0);
  const [message, setMessage] = useState<string>();

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      setFormKey((key) => key + 1);
      setMessage(undefined);
    }
  }

  function handleSuccess(successMessage: string) {
    setMessage(successMessage);
    setOpen(false);
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger render={<Button variant="outline" />}>
          <KeyRound />
          Change password
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change password</DialogTitle>
            <DialogDescription>Enter your current password, then choose a new one.</DialogDescription>
          </DialogHeader>
          <ChangePasswordForm key={formKey} onSuccess={handleSuccess} />
        </DialogContent>
      </Dialog>
      {message && (
        <p role="status" className="text-sm text-emerald-400">
          {message}
        </p>
      )}
    </div>
  );
}

interface ChangePasswordFormProps {
  onSuccess: (message: string) => void;
}

const EMPTY_VALUES: Record<ChangePasswordField, string> = {
  currentPassword: "",
  password: "",
  confirmPassword: "",
};

function ChangePasswordForm({ onSuccess }: ChangePasswordFormProps) {
  // Controlled, and submitted without React's form reset, so the fields stay after a failed attempt
  const [values, setValues] = useState(EMPTY_VALUES);

  function fieldProps(name: ChangePasswordField) {
    return {
      name,
      value: values[name],
      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
        setValues((current) => ({ ...current, [name]: event.target.value })),
    };
  }

  const [state, formAction, pending] = useActionState(
    async (prevState: ChangePasswordState, formData: FormData) => {
      const result = await changePassword(prevState, formData);
      if (result.success) onSuccess(result.data?.message ?? "Password updated.");
      return result;
    },
    INITIAL_STATE,
  );
  useRateLimitToast(state);
  const handleSubmit = useSubmitWithoutReset(formAction);

  return (
    <form action={formAction} onSubmit={handleSubmit} className="grid gap-4">
      <FormError message={state.error} />
      <FormField
        {...fieldProps("currentPassword")}
        type="password"
        label="Current password"
        autoComplete="current-password"
        error={state.fieldErrors?.currentPassword}
        required
      />
      <FormField
        {...fieldProps("password")}
        type="password"
        label="New password"
        autoComplete="new-password"
        error={state.fieldErrors?.password}
        required
      />
      <FormField
        {...fieldProps("confirmPassword")}
        type="password"
        label="Confirm new password"
        autoComplete="new-password"
        error={state.fieldErrors?.confirmPassword}
        required
      />
      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Updating..." : "Update password"}
        </Button>
      </DialogFooter>
    </form>
  );
}
