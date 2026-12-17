"use client";

import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";
import { Sidebar, type SidebarData } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";

const DESKTOP_QUERY = "(min-width: 768px)";

interface DashboardShellProps {
  sidebarData: SidebarData;
  children: React.ReactNode;
}

export function DashboardShell({ sidebarData, children }: DashboardShellProps) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the mobile drawer when the viewport widens to desktop, so its backdrop doesn't stay on screen
  useEffect(() => {
    const desktop = window.matchMedia(DESKTOP_QUERY);
    function closeOnDesktop() {
      if (desktop.matches) setMobileOpen(false);
    }
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  function toggleSidebar() {
    if (window.matchMedia(DESKTOP_QUERY).matches) {
      setDesktopOpen((open) => !open);
    } else {
      setMobileOpen((open) => !open);
    }
  }

  return (
    <div className="flex h-screen">
      <aside
        className={cn(
          "hidden shrink-0 overflow-hidden border-r transition-[width] duration-200 ease-in-out md:block",
          desktopOpen ? "w-64" : "w-14"
        )}
      >
        <Sidebar data={sidebarData} collapsed={!desktopOpen} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 gap-0 bg-sidebar p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Sidebar data={sidebarData} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar onToggleSidebar={toggleSidebar} />
        <main className="flex-1 overflow-y-auto p-6">{children}</main>
      </div>
    </div>
  );
}
