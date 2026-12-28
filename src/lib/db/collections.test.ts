import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getCollectionStats,
  getRecentCollections,
  getSidebarCollections,
} from "@/lib/db/collections";

const { findMany, count } = vi.hoisted(() => ({ findMany: vi.fn(), count: vi.fn() }));

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { collection: { findMany, count } } }));

beforeEach(() => {
  findMany.mockResolvedValue([]);
  count.mockResolvedValue(0);
});

describe("collection queries only read the given user's collections", () => {
  it("getRecentCollections", async () => {
    await getRecentCollections("user-1");

    expect(findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { userId: "user-1" }, take: 6 }),
    );
  });

  it("getSidebarCollections", async () => {
    expect(await getSidebarCollections("user-1")).toEqual({ favorites: [], recent: [] });

    expect(findMany.mock.calls.map(([args]) => args.where)).toEqual([
      { userId: "user-1", isFavorite: true },
      { userId: "user-1", isFavorite: false },
    ]);
  });

  it("getCollectionStats", async () => {
    count.mockResolvedValueOnce(5).mockResolvedValueOnce(2);

    expect(await getCollectionStats("user-1")).toEqual({ total: 5, favorites: 2 });
    expect(count.mock.calls).toEqual([
      [{ where: { userId: "user-1" } }],
      [{ where: { userId: "user-1", isFavorite: true } }],
    ]);
  });
});
