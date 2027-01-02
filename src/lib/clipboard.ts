import { toast } from "sonner";

import type { ItemDetailResponse } from "@/types/items";

const COPY_ERROR = "Could not copy to clipboard";

// Its message is shown to the user
class ItemTextError extends Error {}

export async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard");
  } catch {
    toast.error(COPY_ERROR);
  }
}

// Lists don't include the content, so it is fetched on demand. The clipboard gets the pending
// text right away, because Safari refuses a write that starts after waiting for a request.
export async function copyItemToClipboard(itemId: string): Promise<void> {
  try {
    const blob = fetchItemText(itemId).then((text) => new Blob([text], { type: "text/plain" }));
    // Waiting for both reports a failed request with its own message
    await Promise.all([
      blob,
      navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]),
    ]);
    toast.success("Copied to clipboard");
  } catch (error) {
    toast.error(error instanceof ItemTextError ? error.message : COPY_ERROR);
  }
}

async function fetchItemText(itemId: string): Promise<string> {
  const response = await fetch(`/api/items/${encodeURIComponent(itemId)}`);
  const result: ItemDetailResponse = await response.json();
  if (!result.success) throw new ItemTextError(result.error);

  const text = result.data.content || result.data.url;
  if (!text) throw new ItemTextError("This item has nothing to copy.");
  return text;
}
