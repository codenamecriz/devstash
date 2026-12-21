"use server";

import { AuthError, CredentialsSignin } from "next-auth";

import { signIn, signOut } from "@/auth";
import { EMAIL_NOT_VERIFIED_CODE } from "@/lib/auth-errors";
import { getSafeCallbackUrl } from "@/lib/auth-redirect";
import { loginSchema, resendVerificationSchema } from "@/lib/validations/auth";
import { requestVerificationEmail } from "@/lib/verification";

export interface SignInState {
  success: boolean;
  error?: string;
  // Echoed back so the email field keeps its value after a failed attempt
  email?: string;
  // Set when the password was right but the email isn't verified yet
  unverified?: boolean;
}

export interface ResendVerificationState {
  success: boolean;
  data?: { message: string };
  error?: string;
}

function getSignInErrorState(error: AuthError, email: string): SignInState {
  if (error instanceof CredentialsSignin && error.code === EMAIL_NOT_VERIFIED_CODE) {
    return {
      success: false,
      email,
      unverified: true,
      error: "Please verify your email before signing in. Check your inbox for the link.",
    };
  }
  return {
    success: false,
    email,
    error:
      error.type === "CredentialsSignin"
        ? "Invalid email or password"
        : "Something went wrong. Please try again.",
  };
}

export async function signInWithCredentials(
  _prevState: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail : "";
  const parsed = loginSchema.safeParse({ email, password: formData.get("password") });
  if (!parsed.success) {
    return { success: false, email, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    await signIn("credentials", {
      ...parsed.data,
      redirectTo: getSafeCallbackUrl(formData.get("callbackUrl")),
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return getSignInErrorState(error, email);
    }
    // Re-throw the redirect signal so Next.js can navigate
    throw error;
  }

  return { success: true };
}

export async function resendVerification(
  _prevState: ResendVerificationState,
  formData: FormData,
): Promise<ResendVerificationState> {
  const parsed = resendVerificationSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  try {
    await requestVerificationEmail(parsed.data.email);
  } catch (error) {
    // Logged only: a distinct error here would reveal that the email is registered
    console.error("Failed to resend verification email:", error);
  }

  return {
    success: true,
    data: {
      message: "If that account needs verifying, a new link is on its way. Check your inbox.",
    },
  };
}

export async function signInWithGitHub(formData: FormData) {
  await signIn("github", { redirectTo: getSafeCallbackUrl(formData.get("callbackUrl")) });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/sign-in" });
}
