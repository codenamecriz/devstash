import { ChangePasswordDialog } from "@/components/profile/ChangePasswordDialog";
import { DeleteAccountDialog } from "@/components/profile/DeleteAccountDialog";

interface AccountActionsProps {
  // Only email/password accounts can change a password; GitHub-only accounts have none
  hasPassword: boolean;
}

export function AccountActions({ hasPassword }: AccountActionsProps) {
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Account</h2>

      {hasPassword && (
        <div className="space-y-3 rounded-xl border bg-card p-5">
          <div>
            <h3 className="font-medium">Password</h3>
            <p className="text-sm text-muted-foreground">
              Change the password you use to sign in with your email.
            </p>
          </div>
          <ChangePasswordDialog />
        </div>
      )}

      <div className="space-y-3 rounded-xl border border-destructive/40 bg-card p-5">
        <div>
          <h3 className="font-medium">Delete account</h3>
          <p className="text-sm text-muted-foreground">
            Permanently remove your account and everything in it.
          </p>
        </div>
        <DeleteAccountDialog />
      </div>
    </section>
  );
}
