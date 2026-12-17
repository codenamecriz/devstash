"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

interface SidebarLinkProps {
  href: string;
  icon: React.ReactNode;
  label: string;
  trailing?: React.ReactNode;
  onNavigate?: () => void;
}

export function SidebarLink({ href, icon, label, trailing, onNavigate }: SidebarLinkProps) {
  const isActive = usePathname() === href;

  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={label}
      aria-label={label}
      className={cn(
        "flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors hover:bg-sidebar-accent collapsed:justify-center collapsed:py-2",
        isActive && "bg-sidebar-accent"
      )}
    >
      {icon}
      <span className="flex-1 truncate collapsed:hidden">{label}</span>
      <span className="flex items-center collapsed:hidden">{trailing}</span>
    </Link>
  );
}
