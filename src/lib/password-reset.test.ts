import { beforeEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "@/lib/email";
import {
  getResetTokenStatus,
  requestPasswordResetEmail,
  resetPasswordWithToken,
} from "@/lib/password-reset";
import { hashToken } from "@/lib/tokens";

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
vi.mock("bcryptjs", () => ({ default: { hash: async (value: string) => `hashed:${value}` } }));

const EMAIL = "ada@example.com";
const IDENTIFIER = `reset:${EMAIL}`;
const NOW = new Date("2027-01-01T12:00:00Z");
const SECOND = 1000;
const HOUR = 60 * 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: NOW });
  return () => vi.useRealTimers();
});

describe("requestPasswordResetEmail", () => {
  beforeEach(() => {
    user.findUnique.mockResolvedValue({ password: "hash" });
    verificationToken.findFirst.mockResolvedValue(null);
  });

  it("replaces the old token and emails a link whose token is only stored hashed", async () => {
    await requestPasswordResetEmail(EMAIL);

    const message = vi.mocked(sendEmail).mock.calls[0][0];
    const token = /\/reset-password\?token=([a-f0-9]{64})/.exec(message.text)?.[1] ?? "";
    expect(message.to).toBe(EMAIL);
    expect(message.html).toContain(`https://app.test/reset-password?token=${token}`);

    expect(transaction).toHaveBeenCalledOnce();
    expect(verificationToken.deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { identifier: IDENTIFIER },
    });
    expect(verificationToken.create).toHaveBeenCalledExactlyOnceWith({
      data: {
        identifier: IDENTIFIER,
        token: hashToken(token),
        expires: new Date(NOW.getTime() + HOUR),
      },
    });
  });

  it("sends nothing when a link went out in the last 60 seconds", async () => {
    verificationToken.findFirst.mockResolvedValue({ token: "recent" });

    await requestPasswordResetEmail(EMAIL);

    expect(verificationToken.findFirst).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: {
          identifier: IDENTIFIER,
          expires: { gt: new Date(NOW.getTime() + HOUR - 60 * SECOND) },
        },
      }),
    );
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it.each([
    ["unknown emails", null],
    ["accounts without a password", { password: null }],
  ])("sends nothing to %s", async (_label, found) => {
    user.findUnique.mockResolvedValue(found);

    await requestPasswordResetEmail(EMAIL);

    expect(sendEmail).not.toHaveBeenCalled();
  });
});

describe("getResetTokenStatus", () => {
  const later = new Date(NOW.getTime() + 1);

  it.each([
    ["valid", { identifier: IDENTIFIER, expires: later }],
    ["expired", { identifier: IDENTIFIER, expires: new Date(NOW.getTime() - 1) }],
    ["invalid", { identifier: EMAIL, expires: later }],
    ["invalid", null],
  ])("is %s for %j", async (status, record) => {
    verificationToken.findUnique.mockResolvedValue(record);

    expect(await getResetTokenStatus("abc")).toBe(status);
  });
});

describe("resetPasswordWithToken", () => {
  beforeEach(() => {
    verificationToken.findUnique.mockResolvedValue({
      identifier: IDENTIFIER,
      expires: new Date(NOW.getTime() + 1),
    });
    verificationToken.deleteMany.mockResolvedValue({ count: 1 });
    user.updateMany.mockResolvedValue({ count: 1 });
    transaction.mockImplementation((run: (tx: object) => Promise<string>) =>
      run({ user, verificationToken }),
    );
  });

  it("sets the new password and verifies the email", async () => {
    expect(await resetPasswordWithToken("abc", "new-password")).toBe("reset");
    expect(user.updateMany).toHaveBeenCalledWith({
      where: { email: EMAIL },
      data: { password: "hashed:new-password" },
    });
    expect(user.updateMany).toHaveBeenCalledWith({
      where: { email: EMAIL, emailVerified: null },
      data: { emailVerified: NOW },
    });
  });

  it("changes nothing when another submit already used the token", async () => {
    verificationToken.deleteMany.mockResolvedValue({ count: 0 });

    expect(await resetPasswordWithToken("abc", "new-password")).toBe("invalid");
    expect(user.updateMany).not.toHaveBeenCalled();
  });
});
