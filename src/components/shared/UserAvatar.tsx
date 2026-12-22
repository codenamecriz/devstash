import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  size?: "default" | "sm" | "lg";
  className?: string;
  fallbackClassName?: string;
}

export function getInitials(name?: string | null, email?: string | null) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (words.length > 0) {
    return words
      .slice(0, 2)
      .map((word) => word[0])
      .join("")
      .toUpperCase();
  }
  return email?.[0]?.toUpperCase() ?? "?";
}

export function UserAvatar({
  name,
  email,
  image,
  size = "default",
  className,
  fallbackClassName,
}: UserAvatarProps) {
  const label = name ?? email ?? "User";

  return (
    <Avatar size={size} className={className}>
      {image && <AvatarImage src={image} alt={label} />}
      <AvatarFallback className={fallbackClassName}>{getInitials(name, email)}</AvatarFallback>
    </Avatar>
  );
}
