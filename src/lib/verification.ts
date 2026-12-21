import { createHash, randomBytes } from "node:crypto";

import { getAppUrl, sendEmail } from "@/lib/email";
import { prisma } from "@/lib/prisma";

const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;

export type VerifyEmailResult = "verified" | "expired" | "invalid";

// On unless EMAIL_VERIFICATION_ENABLED is explicitly "false", so a missing variable stays safe
export function isEmailVerificationEnabled() {
  return process.env.EMAIL_VERIFICATION_ENABLED?.trim().toLowerCase() !== "false";
}

// Only the hash is stored, so a leaked database row can't be used as a link
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function createVerificationToken(email: string) {
  const token = randomBytes(32).toString("hex");

  await prisma.$transaction([
    prisma.verificationToken.deleteMany({ where: { identifier: email } }),
    prisma.verificationToken.create({
      data: {
        identifier: email,
        token: hashToken(token),
        expires: new Date(Date.now() + TOKEN_TTL_MS),
      },
    }),
  ]);

  return token;
}

function buildVerificationEmail(link: string) {
  return {
    subject: "Verify your DevStash email",
    text: `Welcome to DevStash!\n\nVerify your email address by opening this link:\n${link}\n\nThe link expires in 24 hours. If you didn't create an account, you can ignore this email.`,
    html: `
      <div style="font-family: system-ui, sans-serif; max-width: 480px; margin: 0 auto; color: #111;">
        <h1 style="font-size: 20px;">Welcome to DevStash</h1>
        <p>Verify your email address to start using your account.</p>
        <p>
          <a href="${link}" style="display: inline-block; padding: 10px 16px; background: #111; color: #fff; border-radius: 6px; text-decoration: none;">
            Verify email
          </a>
        </p>
        <p style="font-size: 13px; color: #555;">Or paste this link into your browser:<br />${link}</p>
        <p style="font-size: 13px; color: #555;">The link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>
      </div>
    `,
  };
}

export async function sendVerificationEmail(email: string) {
  const token = await createVerificationToken(email);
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

  const recentToken = await prisma.verificationToken.findFirst({
    where: {
      identifier: email,
      expires: { gt: new Date(Date.now() + TOKEN_TTL_MS - RESEND_COOLDOWN_MS) },
    },
    select: { token: true },
  });
  if (recentToken) return;

  await sendVerificationEmail(email);
}

export async function verifyEmailToken(token: string): Promise<VerifyEmailResult> {
  const record = await prisma.verificationToken.findUnique({
    where: { token: hashToken(token) },
  });
  if (!record) return "invalid";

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
