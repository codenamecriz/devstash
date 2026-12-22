import { CredentialsSignin } from "next-auth";

export const EMAIL_NOT_VERIFIED_CODE = "email_not_verified";
export const RATE_LIMITED_CODE = "rate_limited";

// Thrown from the credentials authorize step after the password checks out,
// so the sign-in form can tell the user to verify instead of "invalid credentials"
export class EmailNotVerifiedError extends CredentialsSignin {
  code = EMAIL_NOT_VERIFIED_CODE;
}

// Thrown from the credentials authorize step before the password is checked,
// so it covers the sign-in form and direct posts to /api/auth/callback/credentials
export class RateLimitedError extends CredentialsSignin {
  code = RATE_LIMITED_CODE;

  constructor(readonly retryAfterSeconds: number) {
    super();
  }
}
