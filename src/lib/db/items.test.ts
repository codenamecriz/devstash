import { describe, expect, it, vi } from "vitest";

import { Prisma } from "@/generated/prisma/client";
import { getItemDetail, updateItem } from "@/lib/db/items";

const { findFirst, update } = vi.hoisted(() => ({ findFirst: vi.fn(), update: vi.fn() }));

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { item: { findFirst, update } } }));

describe("getItemDetail", () => {
  it("flattens the type, tags and collections", async () => {
    const fields = { id: "item-1", title: "useAuth", content: "code", language: "typescript" };
    findFirst.mockResolvedValue({
      ...fields,
      itemType: { name: "snippet", icon: "Code" },
      tags: [{ name: "auth" }, { name: "react" }],
      collections: [{ collection: { id: "col-1", name: "React Patterns" } }],
    });

    expect(await getItemDetail("item-1")).toEqual({
      ...fields,
      type: { name: "snippet", icon: "Code" },
      tags: ["auth", "react"],
      collections: [{ id: "col-1", name: "React Patterns" }],
    });
  });

  it("only looks up items of the user", async () => {
    findFirst.mockResolvedValue(null);

    await getItemDetail("item-1");

    expect(findFirst).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ where: { id: "item-1", user: { email: "demo@devstash.io" } } }),
    );
  });

  it("returns null when the item does not exist", async () => {
    findFirst.mockResolvedValue(null);

    expect(await getItemDetail("missing")).toBeNull();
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
