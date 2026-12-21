import { CredentialsSignin } from "next-auth";

export const EMAIL_NOT_VERIFIED_CODE = "email_not_verified";

// Thrown from the credentials authorize step after the password checks out,
// so the sign-in form can tell the user to verify instead of "invalid credentials"
export class EmailNotVerifiedError extends CredentialsSignin {
  code = EMAIL_NOT_VERIFIED_CODE;
}
