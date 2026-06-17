import { cn } from "@/lib/utils";

interface AvatarProps {
  initials: string;
  size?: "sm" | "md";
  className?: string;
}

export function Avatar({ initials, size = "md", className }: AvatarProps) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/80 to-primary font-semibold text-white",
        size === "sm" ? "h-10 w-10 text-xs" : "h-11 w-11 text-sm",
        className,
      )}
      aria-hidden
    >
      {initials}
    </div>
  );
}
