import { getAppUrl, sendEmail } from "@/lib/email";
import { buildActionEmail } from "@/lib/email-template";
import { prisma } from "@/lib/prisma";
import { hashToken, hasRecentToken, isPasswordResetIdentifier, replaceToken } from "@/lib/tokens";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

export type VerifyEmailResult = "verified" | "expired" | "invalid";

// On unless EMAIL_VERIFICATION_ENABLED is explicitly "false", so a missing variable stays safe
export function isEmailVerificationEnabled() {
  return process.env.EMAIL_VERIFICATION_ENABLED?.trim().toLowerCase() !== "false";
}

function buildVerificationEmail(link: string) {
  return buildActionEmail({
    subject: "Verify your DevStash email",
    heading: "Welcome to DevStash",
    intro: "Verify your email address to start using your account.",
    buttonLabel: "Verify email",
    link,
    textIntro: "Welcome to DevStash!",
    textAction: "Verify your email address by opening this link:",
    footer:
      "The link expires in 24 hours. If you didn't create an account, you can ignore this email.",
  });
}

export async function sendVerificationEmail(email: string) {
  const token = await replaceToken(email, TOKEN_TTL_MS);
  const link = `${getAppUrl()}/api/auth/verify-email?token=${token}`;
  await sendEmail({ to: email, ...buildVerificationEmail(link) });
}

// Sends a new link only to unverified credential users, at most once per cooldown.
// Callers show the same message either way so registered emails aren't revealed.
export async function requestVerificationEmail(email: string) {
  if (!isEmailVerificationEnabled()) return;

  const user = await prisma.user.findUnique({
    where: { email },
    select: { password: true, emailVerified: true },
  });
  if (!user?.password || user.emailVerified) return;

  if (await hasRecentToken(email, TOKEN_TTL_MS)) return;

  await sendVerificationEmail(email);
}

export async function verifyEmailToken(token: string): Promise<VerifyEmailResult> {
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
  });
  if (!record || isPasswordResetIdentifier(record.identifier)) return "invalid";

  if (record.expires < new Date()) {
    await prisma.verificationToken.deleteMany({ where: { token: record.token } });
    return "expired";
  }

  await prisma.$transaction([
    prisma.user.updateMany({
      where: { email: record.identifier, emailVerified: null },
      data: { emailVerified: new Date() },
    }),
    // deleteMany: a second concurrent click finds nothing to delete instead of throwing
    prisma.verificationToken.deleteMany({ where: { token: record.token } }),
  ]);
  return "verified";
}
