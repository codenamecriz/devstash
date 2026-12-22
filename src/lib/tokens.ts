import { createHash, randomBytes } from "node:crypto";

// Password reset tokens share the VerificationToken table with email verification
// tokens (identifier = email); the prefix keeps the two kinds apart
export const PASSWORD_RESET_IDENTIFIER_PREFIX = "reset:";

export function isPasswordResetIdentifier(identifier: string) {
  return identifier.startsWith(PASSWORD_RESET_IDENTIFIER_PREFIX);
}

// 32 random bytes, hex-encoded (matches tokenSchema in lib/validations/auth.ts)
export function generateToken() {
  return randomBytes(32).toString("hex");
}

// Only the hash is stored, so a leaked database row can't be used as a link
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
