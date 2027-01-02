import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

type MutationResult<T> = { success: true; data: T } | { success: false; error: string };

interface ItemMutation<T> {
  action: () => Promise<MutationResult<T>>;
  successMessage: string;
  // Shown when the request itself fails; otherwise the action's own error is shown
  errorMessage: string;
  onSuccess: (data: T) => void;
}

// Runs an item action with a toast for the outcome, and refreshes the lists when it worked
export function useItemMutation() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function mutate<T>({ action, successMessage, errorMessage, onSuccess }: ItemMutation<T>) {
    setIsPending(true);
    try {
      const result = await action();
      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(successMessage);
      onSuccess(result.data);
      router.refresh();
    } catch {
      toast.error(errorMessage);
    } finally {
      setIsPending(false);
    }
  }

  return { isPending, mutate };
}
