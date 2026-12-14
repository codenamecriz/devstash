import { Settings } from "lucide-react";

import { currentUser } from "@/lib/mock-data";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function SidebarUser() {
  return (
    <div className="flex shrink-0 items-center gap-3 border-t p-3 collapsed:justify-center collapsed:px-0">
      <Avatar size="lg" title={currentUser.name}>
        {currentUser.image && <AvatarImage src={currentUser.image} alt={currentUser.name} />}
        <AvatarFallback>{getInitials(currentUser.name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1 collapsed:hidden">
        <p className="truncate text-sm font-medium">{currentUser.name}</p>
        <p className="truncate text-xs text-muted-foreground">{currentUser.email}</p>
      </div>
      <Button variant="ghost" size="icon" aria-label="Settings" className="collapsed:hidden">
        <Settings />
      </Button>
    </div>
  );
}
