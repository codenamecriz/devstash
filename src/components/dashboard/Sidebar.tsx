import { Logo } from "@/components/dashboard/Logo";
import { SidebarCollections } from "@/components/dashboard/SidebarCollections";
import { SidebarTypes } from "@/components/dashboard/SidebarTypes";
import { SidebarUser } from "@/components/dashboard/SidebarUser";

interface SidebarProps {
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ collapsed = false, onNavigate }: SidebarProps) {
  return (
    <div
      data-collapsed={collapsed}
      className="flex h-full w-full flex-col bg-sidebar text-sidebar-foreground"
    >
      <div className="flex h-13 shrink-0 items-center px-4 collapsed:justify-center collapsed:px-0">
        <Logo />
      </div>
      <nav className="flex-1 divide-y overflow-x-hidden overflow-y-auto">
        <SidebarTypes onNavigate={onNavigate} />
        <SidebarCollections onNavigate={onNavigate} />
      </nav>
      <SidebarUser />
    </div>
  );
}
