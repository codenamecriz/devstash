import bcrypt from "bcryptjs";

import { getAppUrl, sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";
import {
  generateToken,
  hashToken,
  isPasswordResetIdentifier,
  PASSWORD_RESET_IDENTIFIER_PREFIX,
} from "@/lib/tokens";
import { BCRYPT_SALT_ROUNDS } from "@/lib/validations/auth";

const TOKEN_TTL_MS = 60 * 60 * 1000;
const REQUEST_COOLDOWN_MS = 60 * 1000;

export type ResetTokenStatus = "valid" | "expired" | "invalid";
export type ResetPasswordResult = "reset" | "expired" | "invalid";

function getResetIdentifier(email: string) {
  return `${PASSWORD_RESET_IDENTIFIER_PREFIX}${email}`;
}

function getEmailFromIdentifier(identifier: string) {
  return identifier.slice(PASSWORD_RESET_IDENTIFIER_PREFIX.length);
}

async function createPasswordResetToken(email: string) {
  const token = generateToken();
  const identifier = getResetIdentifier(email);

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier } }),
    prisma.verificationToken.create({
      data: {
        identifier,
        token: hashToken(token),
        expires: new Date(Date.now() + TOKEN_TTL_MS),
      },
    }),
  ]);

  return token;
}

function buildPasswordResetEmail(link: string) {
  return {
    subject: "Reset your DevStash password",
    text: `Someone asked to reset the password for your DevStash account.\n\nChoose a new password by opening this link:\n${link}\n\nThe link expires in 1 hour. If you didn't ask for this, you can ignore this email and your password stays the same.`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; color: #111;">
        <h1 style="font-size: 20px;">Reset your password</h1>
        <p>Someone asked to reset the password for your DevStash account.</p>
        <p>
          <a href="${link}" style="display: inline-block; padding: 10px 16px; background: #111; color: #fff; border-radius: 6px; text-decoration: none;">
            Choose a new password
          </a>
        </p>
        <p style="font-size: 13px; color: #555;">Or paste this link into your browser:<br />${link}</p>
        <p style="font-size: 13px; color: #555;">The link expires in 1 hour. If you didn't ask for this, you can ignore this email and your password stays the same.</p>
      </div>
    `,
  };
}

// Sends a reset link only to users with a password, at most once per cooldown.
// Callers show the same message either way so registered emails aren't revealed.
export async function requestPasswordResetEmail(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { password: true },
  });
  if (!user?.password) return;

  const recentToken = await prisma.verificationToken.findFirst({
    where: {
      identifier: getResetIdentifier(email),
      expires: { gt: new Date(Date.now() + TOKEN_TTL_MS - REQUEST_COOLDOWN_MS) },
    },
    select: { token: true },
  });
  if (recentToken) return;

  const token = await createPasswordResetToken(email);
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
