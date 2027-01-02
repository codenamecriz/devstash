import { beforeEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "@/lib/email";
import { hashToken } from "@/lib/tokens";
import { requestVerificationEmail, sendVerificationEmail, verifyEmailToken } from "@/lib/verification";

const { user, verificationToken, transaction } = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), updateMany: vi.fn() },
  verificationToken: {
    create: vi.fn(),
    deleteMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
  },
  transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: { user, verificationToken, $transaction: transaction },
}));
vi.mock("@/lib/email", () => ({ getAppUrl: () => "https://app.test", sendEmail: vi.fn() }));

const EMAIL = "ada@example.com";
const NOW = new Date("2027-01-01T12:00:00Z");
const SECOND = 1000;
const DAY = 24 * 60 * 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  return () => vi.useRealTimers();
});

describe("sendVerificationEmail", () => {
  it("replaces the old token and emails a link whose token is only stored hashed", async () => {
    await sendVerificationEmail(EMAIL);

    const message = vi.mocked(sendEmail).mock.calls[0][0];
    const token = /\/api\/auth\/verify-email\?token=([a-f0-9]{64})/.exec(message.text)?.[1] ?? "";
    expect(message.to).toBe(EMAIL);
    expect(message.html).toContain(`https://app.test/api/auth/verify-email?token=${token}`);

    expect(transaction).toHaveBeenCalledOnce();
    expect(verificationToken.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { identifier: EMAIL },
    });
    expect(verificationToken.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        identifier: EMAIL,
        token: hashToken(token),
        expires: new Date(NOW.getTime() + DAY),
      },
    });
  });
});

describe("requestVerificationEmail", () => {
  beforeEach(() => {
    vi.stubEnv("EMAIL_VERIFICATION_ENABLED", "true");
    user.findUnique.mockResolvedValue({ password: "hash", emailVerified: null });
    verificationToken.findFirst.mockResolvedValue(null);
  });

  it("sends a link to an unverified user", async () => {
    await requestVerificationEmail(EMAIL);

    expect(sendEmail).toHaveBeenCalledOnce();
  });

  it("sends nothing when a link went out in the last 60 seconds", async () => {
    verificationToken.findFirst.mockResolvedValue({ token: "recent" });

    await requestVerificationEmail(EMAIL);

    expect(verificationToken.findFirst).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: {
          identifier: EMAIL,
          expires: { gt: new Date(NOW.getTime() + DAY - 60 * SECOND) },
        },
      }),
    );
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it.each([
    ["unknown emails", null],
    ["accounts without a password", { password: null, emailVerified: null }],
    ["verified users", { password: "hash", emailVerified: NOW }],
  ])("sends nothing to %s", async (_label, found) => {
    user.findUnique.mockResolvedValue(found);

    await requestVerificationEmail(EMAIL);

    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("verifyEmailToken", () => {
  const record = { identifier: EMAIL, token: hashToken("abc"), expires: new Date(NOW.getTime() + 1) };

  it("verifies the user and uses up the token", async () => {
    verificationToken.findUnique.mockResolvedValue(record);

    expect(await verifyEmailToken("abc")).toBe("verified");
    expect(verificationToken.findUnique).toHaveBeenCalledWith({ where: { token: record.token } });
    expect(user.updateMany).toHaveBeenCalledExactlyOnceWith({
      where: { email: EMAIL, emailVerified: null },
      data: { emailVerified: NOW },
    });
    expect(verificationToken.deleteMany).toHaveBeenCalledWith({ where: { token: record.token } });
  });

  it("rejects an expired token", async () => {
    verificationToken.findUnique.mockResolvedValue({
      ...record,
      expires: new Date(NOW.getTime() - 1),
    });

    expect(await verifyEmailToken("abc")).toBe("expired");
    expect(user.updateMany).not.toHaveBeenCalled();
  });

  it.each([
    ["an unknown token", null],
    ["a password reset token", { ...record, identifier: `reset:${EMAIL}` }],
  ])("rejects %s", async (_label, found) => {
    verificationToken.findUnique.mockResolvedValue(found);

    expect(await verifyEmailToken("abc")).toBe("invalid");
    expect(user.updateMany).not.toHaveBeenCalled();
  });
});
