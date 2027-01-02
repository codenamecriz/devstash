import { createHash, randomBytes } from "node:crypto";

import { prisma } from "@/lib/prisma";

// A new link is emailed at most this often per address
const SEND_COOLDOWN_MS = 60 * 1000;

// Password reset tokens share the VerificationToken table with email verification
// tokens (identifier = email); the prefix keeps the two kinds apart
export const PASSWORD_RESET_IDENTIFIER_PREFIX = "reset:";

export function isPasswordResetIdentifier(identifier: string) {
  return identifier.startsWith(PASSWORD_RESET_IDENTIFIER_PREFIX);
}

// 32 random bytes, hex-encoded (matches tokenSchema in lib/validations/auth.ts)
function generateToken() {
  return randomBytes(32).toString("hex");
}

// Only the hash is stored, so a leaked database row can't be used as a link
export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

// Creates a token that expires after ttlMs; older ones for the same identifier stop working
export async function replaceToken(identifier: string, ttlMs: number): Promise<string> {
  const token = generateToken();

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: { identifier, token: hashToken(token), expires: new Date(Date.now() + ttlMs) },
    }),
  ]);

  return token;
}

// The creation time isn't stored, so it's worked out from the expiry: pass the same ttlMs
export async function hasRecentToken(identifier: string, ttlMs: number): Promise<boolean> {
  const recentToken = await prisma.verificationToken.findFirst({
    where: { identifier, expires: { gt: new Date(Date.now() + ttlMs - SEND_COOLDOWN_MS) } },
    select: { token: true },
  });
  return recentToken !== null;
}
