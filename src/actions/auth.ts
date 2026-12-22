"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError, CredentialsSignin } from "next-auth";

import { signIn, signOut } from "@/auth";
import { EMAIL_NOT_VERIFIED_CODE, RateLimitedError } from "@/lib/auth-errors";
import { getSafeCallbackUrl } from "@/lib/auth-redirect";
import { requestPasswordResetEmail, resetPasswordWithToken } from "@/lib/password-reset";
import {
  checkRateLimit,
  getClientIp,
  getRateLimitKey,
  getRateLimitMessage,
  getRetryAfterSeconds,
  type RateLimitAction,
} from "@/lib/rate-limit";
import {
  forgotPasswordSchema,
  loginSchema,
  resendVerificationSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";
import { requestVerificationEmail } from "@/lib/verification";

// Shown by the forms as a toast rather than inline
interface RateLimitedState {
  rateLimitError?: string;
}

export interface SignInState extends RateLimitedState {
  success: boolean;
  error?: string;
  // Echoed back so the email field keeps its value after a failed attempt
  email?: string;
  // Set when the password was right but the email isn't verified yet
  unverified?: boolean;
}

export interface ResendVerificationState extends RateLimitedState {
  success: boolean;
  data?: { message: string };
  error?: string;
}

export type RequestPasswordResetState = ResendVerificationState;

export interface ResetPasswordState extends RateLimitedState {
  success: boolean;
  error?: string;
  fieldErrors?: { password?: string; confirmPassword?: string };
  // Set when the link is expired, used or invalid, so the form can offer a new one
  tokenInvalid?: boolean;
}

// Returns the toast message when the limit is hit, or undefined when the request may go ahead
async function getRateLimitError(
  action: RateLimitAction,
  email?: string,
): Promise<string | undefined> {
  const ip = getClientIp(await headers());
  const limit = await checkRateLimit(action, getRateLimitKey(ip, email));
  return limit.success ? undefined : getRateLimitMessage(getRetryAfterSeconds(limit.reset));
}

function getSignInErrorState(error: AuthError, email: string): SignInState {
  // Thrown from authorize, which holds the login limit so direct API posts are covered too
  if (error instanceof RateLimitedError) {
    return {
      success: false,
      email,
      rateLimitError: getRateLimitMessage(error.retryAfterSeconds),
    };
  }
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

  const rateLimitError = await getRateLimitError("resendVerification", parsed.data.email);
  if (rateLimitError) return { success: false, rateLimitError };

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

export async function requestPasswordReset(
  _prevState: RequestPasswordResetState,
  formData: FormData,
): Promise<RequestPasswordResetState> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const rateLimitError = await getRateLimitError("forgotPassword");
  if (rateLimitError) return { success: false, rateLimitError };

  try {
    await requestPasswordResetEmail(parsed.data.email);
  } catch (error) {
    // Logged only: a distinct error here would reveal that the email is registered
    console.error("Failed to send password reset email:", error);
  }

  return {
    success: true,
    data: { message: "If an account exists for that email, a reset link is on its way." },
  };
}

const INVALID_LINK_STATE: ResetPasswordState = {
  success: false,
  tokenInvalid: true,
  error: "This reset link is invalid, expired or already used.",
};

export async function resetPassword(
  _prevState: ResetPasswordState,
  formData: FormData,
): Promise<ResetPasswordState> {
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    const fieldErrors: ResetPasswordState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "token") return INVALID_LINK_STATE;
      if ((field === "password" || field === "confirmPassword") && !fieldErrors[field]) {
        fieldErrors[field] = issue.message;
      }
    }
    return { success: false, fieldErrors };
  }

  const rateLimitError = await getRateLimitError("resetPassword");
  if (rateLimitError) return { success: false, rateLimitError };

  try {
    const result = await resetPasswordWithToken(parsed.data.token, parsed.data.password);
    if (result !== "reset") return INVALID_LINK_STATE;
  } catch (error) {
    console.error("Failed to reset password:", error);
    return { success: false, error: "Something went wrong. Please try again." };
  }

  redirect("/sign-in?reset=1");
}

export async function signInWithGitHub(formData: FormData) {
  await signIn("github", { redirectTo: getSafeCallbackUrl(formData.get("callbackUrl")) });
}

export async function signOutUser() {
  await signOut({ redirectTo: "/sign-in" });
}
