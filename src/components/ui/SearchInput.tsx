import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchInputProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  size?: "sm" | "md";
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search",
  className,
  size = "md",
}: SearchInputProps) {
  return (
    <div className={cn("relative", className)}>
      <Search
        className={cn(
          "absolute left-3 top-1/2 -translate-y-1/2 text-text-muted",
          size === "sm" ? "h-4 w-4" : "h-5 w-5",
        )}
        strokeWidth={1.5}
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        placeholder={placeholder}
        className={cn(
          "w-full rounded-input border border-transparent bg-surface-muted text-sm text-text-secondary placeholder:text-text-placeholder outline-none transition focus:border-primary/30 focus:bg-white",
          size === "sm" ? "py-2 pl-9 pr-3" : "py-2.5 pl-10 pr-4",
        )}
      />
    </div>
  );
}
