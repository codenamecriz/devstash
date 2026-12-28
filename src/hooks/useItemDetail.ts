import { useEffect, useState } from "react";

import type { ItemDetailJson, ItemDetailResponse } from "@/types/items";

interface ItemDetailState {
  detail?: ItemDetailJson;
  error?: string;
}

interface UseItemDetailResult extends ItemDetailState {
  // Replaces the loaded detail, e.g. with the result of a save
  setDetail: (detail: ItemDetailJson) => void;
}

// Fetches the item on mount; both fields are undefined while loading.
// Give the component a key per item so the state never carries over to another one.
export function useItemDetail(id: string): UseItemDetailResult {
  const [state, setState] = useState<ItemDetailState>({});

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/items/${encodeURIComponent(id)}`, {
          signal: controller.signal,
        });
        const result: ItemDetailResponse = await response.json();
        if (controller.signal.aborted) return;
        setState(result.success ? { detail: result.data } : { error: result.error });
      } catch {
        if (controller.signal.aborted) return;
        setState({ error: "Could not load this item. Please try again." });
      }
    }

    load();
    return () => controller.abort();
  }, [id]);

  return { ...state, setDetail: (detail) => setState({ detail }) };
}
