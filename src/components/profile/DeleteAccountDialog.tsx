"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { Trash2 } from "lucide-react";

import { deleteAccount } from "@/actions/profile";
import { FormError, FormField } from "@/components/shared/FormField";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DELETE_ACCOUNT_CONFIRMATION } from "@/lib/validations/auth";

export function DeleteAccountDialog() {
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState<string>();
  const [deleting, startDelete] = useTransition();

  const confirmed = confirmation === DELETE_ACCOUNT_CONFIRMATION;

  function handleOpenChange(nextOpen: boolean) {
    // Keep the dialog up while the delete runs, and start fresh on reopen
    if (deleting) return;
    setOpen(nextOpen);
    if (nextOpen) {
      setConfirmation("");
      setError(undefined);
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!confirmed) return;

    startDelete(async () => {
      // On success the action signs out and redirects, so only failures come back
      try {
        const result = await deleteAccount(confirmation);
        if (!result.success) setError(result.error);
      } catch (error) {
        // The redirect after a successful delete also arrives as an error
        unstable_rethrow(error);
        setError("Something went wrong. Please try again.");
      }
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>
        <Trash2 />
        Delete account
      </AlertDialogTrigger>
      <AlertDialogContent>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes your account with all of your items and collections. It
              can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <FormError message={error} />
          <FormField
            name="confirmation"
            label={`Type ${DELETE_ACCOUNT_CONFIRMATION} to confirm`}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            spellCheck={false}
            disabled={deleting}
          />
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction type="submit" variant="destructive" disabled={!confirmed || deleting}>
              {deleting ? "Deleting..." : "Delete account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
