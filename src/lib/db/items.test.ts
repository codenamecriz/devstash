import { describe, expect, it, vi } from "vitest";

import { getItemDetail } from "@/lib/db/items";

const { findFirst } = vi.hoisted(() => ({ findFirst: vi.fn() }));

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: { item: { findFirst } } }));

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
