import { describe, expect, it, vi } from "vitest";

import { hashToken, hasRecentToken, replaceToken } from "@/lib/tokens";

const { create, deleteMany, findFirst } = vi.hoisted(() => ({
  create: vi.fn(),
  deleteMany: vi.fn(),
  findFirst: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    verificationToken: { create, deleteMany, findFirst },
    $transaction: async (queries: unknown[]) => queries,
  },
}));

describe("replaceToken", () => {
  it("returns a new random token each time and stores only its hash", async () => {
    const first = await replaceToken("ada@example.com", 1000);
    const second = await replaceToken("ada@example.com", 1000);

    expect(first).toMatch(/^[a-f0-9]{64}$/);
    expect(second).not.toBe(first);
    expect(create.mock.calls[0][0].data.token).toBe(hashToken(first));
    expect(deleteMany).toHaveBeenCalledWith({ where: { identifier: "ada@example.com" } });
  });
});

describe("hasRecentToken", () => {
  it.each([
    [true, { token: "hash" }],
    [false, null],
  ])("is %s when the query finds %j", async (expected, found) => {
    findFirst.mockResolvedValue(found);

    expect(await hasRecentToken("ada@example.com", 1000)).toBe(expected);
  });
});
