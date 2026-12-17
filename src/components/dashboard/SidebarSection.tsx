"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

interface SidebarSectionProps {
  title: string;
  className?: string;
  children: React.ReactNode;
}

export function SidebarSection({ title, className, children }: SidebarSectionProps) {
  const [open, setOpen] = useState(true);

  return (
    <section className={cn("px-2 py-3", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex items-center gap-1 rounded-md px-2 py-1 text-sm text-muted-foreground transition-colors hover:text-foreground collapsed:hidden"
      >
        {title}
        <ChevronDown
          className={cn("size-3.5 transition-transform duration-200", !open && "-rotate-90")}
        />
      </button>
      {/* Icons stay visible in the collapsed rail even if the section is closed */}
      <div className={cn("mt-1 collapsed:mt-0 collapsed:block", !open && "hidden")}>{children}</div>
    </section>
  );
}
