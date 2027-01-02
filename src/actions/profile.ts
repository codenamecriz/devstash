"use server";

import { auth, signOut } from "@/auth";
import { changeUserPassword, deleteUserAccount } from "@/lib/account";
import { checkRateLimit, getRateLimitMessage, getRetryAfterSeconds } from "@/lib/rate-limit";
import { changePasswordSchema, deleteAccountSchema } from "@/lib/validations/auth";

export type ChangePasswordField = "currentPassword" | "password" | "confirmPassword";

export interface ChangePasswordState {
  success: boolean;
  data?: { message: string };
  error?: string;
  rateLimitError?: string;
  fieldErrors?: Partial<Record<ChangePasswordField, string>>;
}

export interface DeleteAccountState {
  success: boolean;
  error?: string;
}

const SIGNED_OUT_ERROR = "Your session has ended. Sign in again to continue.";
const GENERIC_ERROR = "Something went wrong. Please try again.";

function isChangePasswordField(field: unknown): field is ChangePasswordField {
  return field === "currentPassword" || field === "password" || field === "confirmPassword";
}

export async function changePassword(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: SIGNED_OUT_ERROR };

  const parsed = changePasswordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const fieldErrors: ChangePasswordState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (isChangePasswordField(field) && !fieldErrors[field]) fieldErrors[field] = issue.message;
    }
    return { success: false, fieldErrors };
  }

  // Per user, so a hijacked session can't be used to guess the current password
  const limit = await checkRateLimit("changePassword", session.user.id);
  if (!limit.success) {
    const rateLimitError = getRateLimitMessage(getRetryAfterSeconds(limit.reset));
    return { success: false, rateLimitError };
  }

  try {
    const { currentPassword, password } = parsed.data;
    const result = await changeUserPassword(session.user.id, currentPassword, password);
    if (result === "wrong-password") {
      return { success: false, fieldErrors: { currentPassword: "Current password is incorrect" } };
    }
    if (result === "no-password") {
      return { success: false, error: "This account signs in with GitHub and has no password." };
    }
  } catch (error) {
    console.error("Failed to change password:", error);
    return { success: false, error: GENERIC_ERROR };
  }

  return { success: true, data: { message: "Password updated." } };
}

export async function deleteAccount(confirmation: string): Promise<DeleteAccountState> {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: SIGNED_OUT_ERROR };

  const parsed = deleteAccountSchema.safeParse({ confirmation });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    await deleteUserAccount(session.user.id);
  } catch (error) {
    console.error("Failed to delete account:", error);
    return { success: false, error: GENERIC_ERROR };
  }

  // Outside the try: signOut throws the redirect signal
  await signOut({ redirectTo: "/sign-in?deleted=1" });
  return { success: true };
}
