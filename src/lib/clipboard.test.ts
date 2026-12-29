import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";

import { copyToClipboard } from "@/lib/clipboard";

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
