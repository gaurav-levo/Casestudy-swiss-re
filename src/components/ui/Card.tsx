import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-surface shadow-card sm:rounded-3xl lg:rounded-card",
        className,
      )}
    >
      {children}
    </div>
  );
}
