import { beforeEach, describe, expect, it, vi } from "vitest";

import { getProfile } from "@/lib/db/profile";

const { findUser, countItems, countCollections, findTypes } = vi.hoisted(() => ({
  findUser: vi.fn(),
  countItems: vi.fn(),
  countCollections: vi.fn(),
  findTypes: vi.fn(),
}));

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: findUser },
    item: { count: countItems },
    collection: { count: countCollections },
    itemType: { findMany: findTypes },
  },
}));

describe("getProfile", () => {
  const info = { name: "Ada", email: "ada@example.com", image: null, createdAt: new Date(0) };

  beforeEach(() => {
    countItems.mockResolvedValue(3);
    countCollections.mockResolvedValue(1);
    findTypes.mockResolvedValue([
      { id: "t-link", name: "link", icon: "Link", _count: { items: 0 } },
      { id: "t-snippet", name: "snippet", icon: "Code", _count: { items: 3 } },
    ]);
  });

  it("returns the user's totals and counts per type in display order, without the hash", async () => {
    findUser.mockResolvedValue({ ...info, password: "hash" });

    expect(await getProfile("user-1")).toEqual({
      ...info,
      hasPassword: true,
      stats: {
        items: 3,
        collections: 1,
        types: [
          { id: "t-snippet", name: "snippet", icon: "Code", itemCount: 3 },
          { id: "t-link", name: "link", icon: "Link", itemCount: 0 },
        ],
      },
    });
    expect(findTypes).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { isSystem: true },
        select: expect.objectContaining({
          _count: { select: { items: { where: { userId: "user-1" } } } },
        }),
      }),
    );
  });

  it("is null when the user no longer exists", async () => {
    findUser.mockResolvedValue(null);

    expect(await getProfile("user-1")).toBeNull();
  });
});
