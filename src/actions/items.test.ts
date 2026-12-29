import { beforeEach, describe, expect, it, vi } from "vitest";

import { createItem, deleteItem, updateItem } from "@/actions/items";
import {
  createItem as createItemQuery,
  deleteItem as deleteItemQuery,
  updateItem as updateItemQuery,
  type ItemDetail,
} from "@/lib/db/items";
import { deleteStoredFile, getStoredFileInfo } from "@/lib/r2";

const { auth } = vi.hoisted(() => ({ auth: vi.fn() }));

vi.mock("@/auth", () => ({ auth }));
vi.mock("@/lib/db/items", () => ({
  createItem: vi.fn(),
  deleteItem: vi.fn(),
  updateItem: vi.fn(),
}));
vi.mock("@/lib/r2", async (importOriginal) => ({
  isOwnFileKey: (await importOriginal<typeof import("@/lib/r2")>()).isOwnFileKey,
  deleteStoredFile: vi.fn(),
  getStoredFileInfo: vi.fn(),
}));

const item = { id: "item-1", title: "useAuth" } as ItemDetail;

beforeEach(() => {
  auth.mockResolvedValue({ user: { id: "user-1" } });
  vi.mocked(updateItemQuery).mockResolvedValue(item);
});

describe("createItem", () => {
  // The dialog sends every field, whatever the type
  const form = {
    title: " My item ",
    description: " ",
    content: "  code\n",
    language: " bash ",
    url: " https://nextjs.org ",
    tags: ["react", " react "],
  };
  const common = { title: "My item", description: null, tags: ["react"] };

  beforeEach(() => {
    vi.mocked(createItemQuery).mockResolvedValue(item);
  });

  it.each([
    ["snippet", { content: "  code\n", language: "bash" }],
    ["command", { content: "  code\n", language: "bash" }],
    ["prompt", { content: "  code\n" }],
    ["note", { content: "  code\n" }],
    ["link", { url: "https://nextjs.org" }],
  ] as const)("saves only the fields of a %s", async (type, fields) => {
    expect(await createItem({ type, ...form })).toEqual({ success: true, data: item });
    expect(createItemQuery).toHaveBeenCalledExactlyOnceWith("user-1", {
      type,
      ...common,
      ...fields,
    });
  });

  it("rejects signed-out users", async () => {
    auth.mockResolvedValue(null);

    expect(await createItem({ type: "note", ...form })).toEqual({
      success: false,
      error: expect.stringContaining("session has ended"),
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it.each([
    ["a blank title", { type: "note", title: " ", tags: [] }, "Title is required"],
    ["a link without a URL", { type: "link", title: "x", tags: [] }, "URL is required"],
    ["a link with a blank URL", { type: "link", title: "x", url: " ", tags: [] }, "URL is required"],
    [
      "a javascript: URL",
      { type: "link", title: "x", url: "javascript:alert(1)", tags: [] },
      "Enter a valid URL starting with http:// or https://",
    ],
    ["an unknown type", { type: "video", title: "x", tags: [] }, "Choose an item type"],
    ["a file without an upload", { type: "file", title: "x", tags: [] }, "Choose a file to upload"],
    ["a missing type", { title: "x", tags: [] }, "Choose an item type"],
  ])("rejects %s", async (_name, data, error) => {
    expect(await createItem(data as Parameters<typeof createItem>[0])).toEqual({
      success: false,
      error,
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("hides internal errors from the user", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createItemQuery).mockRejectedValue(new Error("db down"));

    expect(await createItem({ type: "note", ...form })).toEqual({
      success: false,
      error: "Something went wrong. Please try again.",
    });
  });
});

describe("createItem with a file", () => {
  const fileKey = "user-1/image/a.png";
  const form = { type: "image" as const, title: "Logo", tags: [], fileKey };

  beforeEach(() => {
    vi.mocked(createItemQuery).mockResolvedValue(item);
    vi.mocked(getStoredFileInfo).mockResolvedValue({ fileName: "logo.png", fileSize: 42 });
  });

  it("saves the name and size stored in R2", async () => {
    expect(await createItem(form)).toEqual({ success: true, data: item });
    expect(createItemQuery).toHaveBeenCalledExactlyOnceWith("user-1", {
      type: "image",
      title: "Logo",
      tags: [],
      fileUrl: fileKey,
      fileName: "logo.png",
      fileSize: 42,
    });
    expect(deleteStoredFile).not.toHaveBeenCalled();
  });

  it.each(["user-2/image/a.png", "user-1/file/a.pdf"])("rejects the key %s", async (key) => {
    expect(await createItem({ ...form, fileKey: key })).toMatchObject({ success: false });
    expect(getStoredFileInfo).not.toHaveBeenCalled();
    expect(createItemQuery).not.toHaveBeenCalled();
    expect(deleteStoredFile).not.toHaveBeenCalled();
  });

  it("rejects a key without a stored file", async () => {
    vi.mocked(getStoredFileInfo).mockResolvedValue(null);

    expect(await createItem(form)).toEqual({
      success: false,
      error: expect.stringContaining("could not be found"),
    });
    expect(createItemQuery).not.toHaveBeenCalled();
  });

  it("removes the upload when the item can't be saved", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(createItemQuery).mockRejectedValue(new Error("db down"));

    expect(await createItem(form)).toMatchObject({ success: false });
    expect(deleteStoredFile).toHaveBeenCalledExactlyOnceWith(fileKey);
  });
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

describe("deleteItem", () => {
  it("deletes the item for the signed-in user", async () => {
    vi.mocked(deleteItemQuery).mockResolvedValue({ fileKey: null });

    expect(await deleteItem("item-1")).toEqual({ success: true, data: null });
    expect(deleteItemQuery).toHaveBeenCalledExactlyOnceWith("user-1", "item-1");
    expect(deleteStoredFile).not.toHaveBeenCalled();
  });

  it("deletes the item's file from R2", async () => {
    vi.mocked(deleteItemQuery).mockResolvedValue({ fileKey: "user-1/file/a.pdf" });

    expect(await deleteItem("item-1")).toEqual({ success: true, data: null });
    expect(deleteStoredFile).toHaveBeenCalledExactlyOnceWith("user-1/file/a.pdf");
  });

  it("rejects signed-out users", async () => {
    auth.mockResolvedValue(null);

    expect(await deleteItem("item-1")).toEqual({
      success: false,
      error: expect.stringContaining("session has ended"),
    });
    expect(deleteItemQuery).not.toHaveBeenCalled();
  });

  it("rejects an id that is not a string", async () => {
    const id = { not: "" } as unknown as string;

    expect(await deleteItem(id)).toMatchObject({ success: false });
    expect(deleteItemQuery).not.toHaveBeenCalled();
  });

  it("reports an item the user does not own as not found", async () => {
    vi.mocked(deleteItemQuery).mockResolvedValue(null);

    expect(await deleteItem("item-2")).toEqual({
      success: false,
      error: "This item could not be found.",
    });
  });

  it("hides internal errors from the user", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(deleteItemQuery).mockRejectedValue(new Error("db down"));

    expect(await deleteItem("item-1")).toEqual({
      success: false,
      error: "Something went wrong. Please try again.",
    });
  });
});
