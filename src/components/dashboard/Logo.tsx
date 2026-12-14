import { Layers } from "lucide-react";

export function Logo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-linear-to-br from-indigo-500 to-violet-500">
        <Layers className="size-4.5 text-white" />
      </div>
      <span className="text-lg font-semibold tracking-tight collapsed:hidden">DevStash</span>
    </div>
  );
}
