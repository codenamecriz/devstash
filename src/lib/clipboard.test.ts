import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";

import { copyItemToClipboard, copyToClipboard } from "@/lib/clipboard";

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const writeText = vi.fn();

describe("copyToClipboard", () => {
  beforeEach(() => vi.stubGlobal("navigator", { clipboard: { writeText } }));
  afterEach(() => vi.unstubAllGlobals());

  it("copies the text and confirms it", async () => {
    writeText.mockResolvedValue(undefined);
    await copyToClipboard("git status");
    expect(writeText).toHaveBeenCalledWith("git status");
    expect(toast.success).toHaveBeenCalledWith("Copied to clipboard");
  });

  it("shows an error when the browser refuses", async () => {
    writeText.mockRejectedValue(new Error("denied"));
    await copyToClipboard("git status");
    expect(toast.error).toHaveBeenCalledWith("Could not copy to clipboard");
    expect(toast.success).not.toHaveBeenCalled();
  });
});

describe("copyItemToClipboard", () => {
  const fetchMock = vi.fn();
  const write = vi.fn();

  // Like the browser, writing waits for the pending text and fails with it
  class FakeClipboardItem {
    constructor(readonly data: Record<string, Promise<Blob>>) {}
  }

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("ClipboardItem", FakeClipboardItem);
    vi.stubGlobal("navigator", { clipboard: { write } });
    write.mockImplementation(async ([item]: FakeClipboardItem[]) => {
      await item.data["text/plain"];
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  function respondWith(body: unknown) {
    fetchMock.mockResolvedValue({ json: async () => body });
  }

  it.each([
    ["content", { content: "git status", url: null }, "git status"],
    ["URL", { content: null, url: "https://nextjs.org" }, "https://nextjs.org"],
  ])("copies the item's %s", async (_name, data, expected) => {
    respondWith({ success: true, data });
    await copyItemToClipboard("item-1");

    expect(fetchMock).toHaveBeenCalledExactlyOnceWith("/api/items/item-1");
    const blob: Blob = await write.mock.calls[0][0][0].data["text/plain"];
    expect(await blob.text()).toBe(expected);
    expect(toast.success).toHaveBeenCalledWith("Copied to clipboard");
  });

  it("says when the item is empty", async () => {
    respondWith({ success: true, data: { content: null, url: null } });
    await copyItemToClipboard("item-1");
    expect(toast.error).toHaveBeenCalledWith("This item has nothing to copy.");
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("shows the server's error", async () => {
    respondWith({ success: false, error: "This item could not be found." });
    await copyItemToClipboard("item-1");
    expect(toast.error).toHaveBeenCalledWith("This item could not be found.");
  });

  it.each([
    ["the request fails", () => fetchMock.mockRejectedValue(new TypeError("offline"))],
    [
      "the browser refuses",
      () => {
        respondWith({ success: true, data: { content: "x", url: null } });
        write.mockRejectedValue(new Error("denied"));
      },
    ],
  ])("shows a general error when %s", async (_name, arrange) => {
    arrange();
    await copyItemToClipboard("item-1");
    expect(toast.error).toHaveBeenCalledWith("Could not copy to clipboard");
  });
});
