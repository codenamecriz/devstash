import bcrypt from "bcryptjs";

import { getAppUrl, sendEmail } from "@/lib/email";
import { buildActionEmail } from "@/lib/email-template";
import { prisma } from "@/lib/prisma";
import {
  hashToken,
  hasRecentToken,
  isPasswordResetIdentifier,
  PASSWORD_RESET_IDENTIFIER_PREFIX,
  replaceToken,
} from "@/lib/tokens";
import { BCRYPT_SALT_ROUNDS } from "@/lib/validations/auth";

const TOKEN_TTL_MS = 60 * 60 * 1000;

export type ResetTokenStatus = "valid" | "expired" | "invalid";
export type ResetPasswordResult = "reset" | "expired" | "invalid";

function getResetIdentifier(email: string) {
  return `${PASSWORD_RESET_IDENTIFIER_PREFIX}${email}`;
}

function getEmailFromIdentifier(identifier: string) {
  return identifier.slice(PASSWORD_RESET_IDENTIFIER_PREFIX.length);
}

function buildPasswordResetEmail(link: string) {
  const intro = "Someone asked to reset the password for your DevStash account.";
  return buildActionEmail({
    subject: "Reset your DevStash password",
    heading: "Reset your password",
    intro,
    buttonLabel: "Choose a new password",
    link,
    textIntro: intro,
    textAction: "Choose a new password by opening this link:",
    footer:
      "The link expires in 1 hour. If you didn't ask for this, you can ignore this email and your password stays the same.",
  });
}

// Sends a reset link only to users with a password, at most once per cooldown.
// Callers show the same message either way so registered emails aren't revealed.
export async function requestPasswordResetEmail(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { password: true },
  });
  if (!user?.password) return;

  const identifier = getResetIdentifier(email);
  if (await hasRecentToken(identifier, TOKEN_TTL_MS)) return;

  const token = await replaceToken(identifier, TOKEN_TTL_MS);
  const link = `${getAppUrl()}/reset-password?token=${token}`;
  await sendEmail({ to: email, ...buildPasswordResetEmail(link) });
}

export async function getResetTokenStatus(token: string): Promise<ResetTokenStatus> {
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
    select: { identifier: true, expires: true },
  });
  if (!record || !isPasswordResetIdentifier(record.identifier)) return "invalid";
  return record.expires < new Date() ? "expired" : "valid";
}

export async function resetPasswordWithToken(
  token: string,
  password: string,
): Promise<ResetPasswordResult> {
  const status = await getResetTokenStatus(token);
  if (status !== "valid") return status;

  const tokenHash = hashToken(token);
  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  return prisma.$transaction(async (tx) => {
    // Claiming the token first makes it single use, even with two submits at once
    const claimed = await tx.verificationToken.findUnique({
      where: { token: tokenHash },
      select: { identifier: true },
    });
    const { count } = await tx.verificationToken.deleteMany({
      where: { token: tokenHash, expires: { gt: new Date() } },
    });
    if (!claimed || count === 0) return "invalid";

    const email = getEmailFromIdentifier(claimed.identifier);
    const updated = await tx.user.updateMany({
      where: { email },
      data: { password: hashedPassword },
    });
    // The user was deleted (or changed email) after the link was sent; the token stays used up
    if (updated.count === 0) return "invalid";

    // The link reached the inbox, which proves the user owns the email
    await tx.user.updateMany({
      where: { email, emailVerified: null },
      data: { emailVerified: new Date() },
    });
    return "reset";
  });
}
