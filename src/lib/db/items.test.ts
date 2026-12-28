import { beforeEach, describe, expect, it, vi } from "vitest";

import { Prisma } from "@/generated/prisma/client";
import {
  createItem,
  deleteItem,
  getItemDetail,
  getItemsByType,
  getItemStats,
  getPinnedItems,
  getRecentItems,
  getSystemItemTypes,
  updateItem,
} from "@/lib/db/items";

const { create, findFirst, findMany, count, update, deleteMany, findType, findTypes } = vi.hoisted(() => ({
  create: vi.fn(),
  findFirst: vi.fn(),
  findMany: vi.fn(),
  count: vi.fn(),
  update: vi.fn(),
  deleteMany: vi.fn(),
  findType: vi.fn(),
  findTypes: vi.fn(),
}));

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    item: { create, findFirst, findMany, count, update, deleteMany },
    itemType: { findFirstOrThrow: findType, findMany: findTypes },
  },
}));

describe("list and count queries only read the given user's items", () => {
  beforeEach(() => {
    findMany.mockResolvedValue([]);
  });

  it.each([
    ["getPinnedItems", () => getPinnedItems("user-1"), { isPinned: true }],
    ["getRecentItems", () => getRecentItems("user-1"), {}],
    [
      "getItemsByType",
      () => getItemsByType("user-1", "snippet"),
      { itemType: { name: "snippet", isSystem: true } },
    ],
  ])("%s", async (_name, query, filter) => {
    await query();

    expect(findMany).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { userId: "user-1", ...filter } }),
    );
  });

  it("getItemStats", async () => {
    count.mockResolvedValueOnce(18).mockResolvedValueOnce(3);

    expect(await getItemStats("user-1")).toEqual({ total: 18, favorites: 3 });
    expect(count.mock.calls).toEqual([
      [{ where: { userId: "user-1" } }],
      [{ where: { userId: "user-1", isFavorite: true } }],
    ]);
  });

  it("getSystemItemTypes counts per user and keeps the display order", async () => {
    findTypes.mockResolvedValue([
      { id: "t2", name: "link", icon: "Link", _count: { items: 0 } },
      { id: "t1", name: "snippet", icon: "Code", _count: { items: 4 } },
    ]);

    expect(await getSystemItemTypes("user-1")).toEqual([
      { id: "t1", name: "snippet", icon: "Code", itemCount: 4 },
      { id: "t2", name: "link", icon: "Link", itemCount: 0 },
    ]);
    expect(findTypes.mock.calls[0][0].select._count).toEqual({
      select: { items: { where: { userId: "user-1" } } },
    });
  });
});

describe("getItemDetail", () => {
  it("flattens the type, tags and collections", async () => {
    const fields = { id: "item-1", title: "useAuth", content: "code", language: "typescript" };
    findFirst.mockResolvedValue({
      ...fields,
      itemType: { name: "snippet", icon: "Code" },
      tags: [{ name: "auth" }, { name: "react" }],
      collections: [{ collection: { id: "col-1", name: "React Patterns" } }],
    });

    expect(await getItemDetail("user-1", "item-1")).toEqual({
      ...fields,
      type: { name: "snippet", icon: "Code" },
      tags: ["auth", "react"],
      collections: [{ id: "col-1", name: "React Patterns" }],
    });
  });

  it("only looks up items of the user", async () => {
    findFirst.mockResolvedValue(null);

    await getItemDetail("user-1", "item-1");

    expect(findFirst).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { id: "item-1", userId: "user-1" } }),
    );
  });

  it("returns null when the item does not exist", async () => {
    findFirst.mockResolvedValue(null);

    expect(await getItemDetail("user-1", "missing")).toBeNull();
  });
});

describe("createItem", () => {
  it.each([
    [{ type: "snippet", content: "code", language: "typescript" } as const, "TEXT"],
    [{ type: "link", url: "https://nextjs.org" } as const, "URL"],
  ])("creates the item for the user with its system type and tags: %j", async (data, contentType) => {
    const { type, ...fields } = data;
    findType.mockResolvedValue({ id: "type-1" });
    create.mockResolvedValue({
      id: "item-1",
      title: "x",
      itemType: { name: type, icon: "Icon" },
      tags: [{ name: "react" }],
      collections: [],
    });

    expect(await createItem("user-1", { ...data, title: "x", tags: ["react"] })).toEqual({
      id: "item-1",
      title: "x",
      type: { name: type, icon: "Icon" },
      tags: ["react"],
      collections: [],
    });
    expect(findType).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { name: type, isSystem: true } }),
    );
    expect(create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        data: {
          ...fields,
          title: "x",
          contentType,
          userId: "user-1",
          itemTypeId: "type-1",
          tags: {
            connectOrCreate: [{ where: { name: "react" }, create: { name: "react" } }],
          },
        },
      }),
    );
  });

  it("does not create an item when the system type is missing", async () => {
    findType.mockRejectedValue(new Error("no type"));

    await expect(
      createItem("user-1", { type: "note", title: "x", tags: [] }),
    ).rejects.toThrow("no type");
    expect(create).not.toHaveBeenCalled();
  });
});

describe("updateItem", () => {
  it("replaces the tags of the user's own item and returns the flattened item", async () => {
    update.mockResolvedValue({
      id: "item-1",
      title: "useAuth",
      itemType: { name: "snippet", icon: "Code" },
      tags: [{ name: "react" }],
      collections: [],
    });

    expect(await updateItem("user-1", "item-1", { title: "useAuth", tags: ["react"] })).toEqual({
      id: "item-1",
      title: "useAuth",
      type: { name: "snippet", icon: "Code" },
      tags: ["react"],
      collections: [],
    });
    expect(update).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        where: { id: "item-1", userId: "user-1" },
        data: {
          title: "useAuth",
          tags: {
            set: [],
            connectOrCreate: [{ where: { name: "react" }, create: { name: "react" } }],
          },
        },
      }),
    );
  });

  it("returns null when the user has no such item", async () => {
    update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("missing", { code: "P2025", clientVersion: "7" }),
    );

    expect(await updateItem("user-1", "item-1", { title: "x", tags: [] })).toBeNull();
  });

  it("passes other database errors on", async () => {
    update.mockRejectedValue(new Error("db down"));

    await expect(updateItem("user-1", "item-1", { title: "x", tags: [] })).rejects.toThrow(
      "db down",
    );
  });
});

describe("deleteItem", () => {
  it.each([
    ["true when the user's item was deleted", 1, true],
    ["false when the user has no such item", 0, false],
  ])("returns %s", async (_name, count, expected) => {
    deleteMany.mockResolvedValue({ count });

    expect(await deleteItem("user-1", "item-1")).toBe(expected);
    expect(deleteMany).toHaveBeenCalledExactlyOnceWith({
      where: { id: "item-1", userId: "user-1" },
    });
  });
});
