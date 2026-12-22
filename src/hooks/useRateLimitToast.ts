"use client";

import { useEffect } from "react";
import { toast } from "sonner";

interface RateLimitedState {
  rateLimitError?: string;
}

// Each action call returns a new state object, so a repeat block toasts again
export function useRateLimitToast(state: RateLimitedState) {
  useEffect(() => {
    if (state.rateLimitError) toast.error(state.rateLimitError);
  }, [state]);
}
