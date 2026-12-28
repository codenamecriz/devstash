import { beforeEach, describe, expect, it, vi } from "vitest";

import { updateItem } from "@/actions/items";
import { updateItem as updateItemQuery, type ItemDetail } from "@/lib/db/items";

const { auth } = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/db/items", () => ({ updateItem: vi.fn() }));

const item = { id: "item-1", title: "useAuth" } as ItemDetail;

beforeEach(() => {
  auth.mockResolvedValue({ user: { id: "user-1" } });
  vi.mocked(updateItemQuery).mockResolvedValue(item);
});

describe("updateItem", () => {
  it("saves normalized input for the signed-in user and returns the item", async () => {
    const result = await updateItem("item-1", {
      title: "  useAuth ",
      description: "  ",
      content: "  indented\n",
      language: " typescript ",
      tags: [" react ", "auth", "react"],
    });

    expect(result).toEqual({ success: true, data: item });
    expect(updateItemQuery).toHaveBeenCalledExactlyOnceWith("user-1", "item-1", {
      title: "useAuth",
      description: null,
      content: "  indented\n",
      language: "typescript",
      tags: ["react", "auth"],
    });
  });

  it("rejects signed-out users", async () => {
    auth.mockResolvedValue(null);

    expect(await updateItem("item-1", { title: "x", tags: [] })).toEqual({
      success: false,
      error: expect.stringContaining("session has ended"),
    });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it("rejects an id that is not a string", async () => {
    const id = { not: "" } as unknown as string;

    expect(await updateItem(id, { title: "x", tags: [] })).toMatchObject({ success: false });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it.each([
    ["a blank title", { title: "  ", tags: [] }, "Title is required"],
    ["an invalid URL", { title: "x", url: "not a url", tags: [] }, "valid URL"],
    ["a javascript: URL", { title: "x", url: "javascript:alert(1)", tags: [] }, "valid URL"],
    ["a blank tag", { title: "x", tags: [" "] }, "Tags cannot be empty"],
  ])("rejects %s", async (_name, data, message) => {
    expect(await updateItem("item-1", data)).toEqual({
      success: false,
      error: expect.stringContaining(message),
    });
    expect(updateItemQuery).not.toHaveBeenCalled();
  });

  it.each([
    ["https://nextjs.org/docs", "https://nextjs.org/docs"],
    ["", null],
    [null, null],
  ])("accepts the URL %j", async (url, saved) => {
    expect(await updateItem("item-1", { title: "x", url, tags: [] })).toMatchObject({
      success: true,
    });
    expect(updateItemQuery).toHaveBeenCalledWith(
      "user-1",
      "item-1",
      expect.objectContaining({ url: saved }),
    );
  });

  it("stores blank content as null", async () => {
    await updateItem("item-1", { title: "x", content: " \n ", tags: [] });

    expect(updateItemQuery).toHaveBeenCalledWith(
      "user-1",
      "item-1",
      expect.objectContaining({ content: null }),
    );
  });

  it("combines all validation messages into one error", async () => {
    expect(await updateItem("item-1", { title: "", url: "nope", tags: [] })).toEqual({
      success: false,
      error: "Title is required. Enter a valid URL starting with http:// or https://",
    });
  });

  it("reports an item the user does not own as not found", async () => {
    vi.mocked(updateItemQuery).mockResolvedValue(null);

    expect(await updateItem("item-2", { title: "x", tags: [] })).toEqual({
      success: false,
      error: "This item could not be found.",
    });
  });

  it("hides internal errors from the user", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(updateItemQuery).mockRejectedValue(new Error("db down"));

    expect(await updateItem("item-1", { title: "x", tags: [] })).toEqual({
      success: false,
      error: "Something went wrong. Please try again.",
    });
  });
});
