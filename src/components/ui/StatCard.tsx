import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  trend?: {
    value: string;
    direction: "up" | "down";
    label: string;
  };
  icon: LucideIcon;
  iconBg?: string;
  children?: React.ReactNode;
}

export function StatCard({
  title,
  value,
  trend,
  icon: Icon,
  iconBg = "bg-accent-green-bg",
  children,
}: StatCardProps) {
  return (
    <Card className="flex items-center gap-3 p-4 sm:gap-4 sm:p-6">
      <div
        className={cn(
          "flex h-12 w-12 shrink-0 items-center justify-center rounded-full sm:h-16 sm:w-16",
          iconBg,
        )}
      >
        <Icon className="h-6 w-6 text-accent-green sm:h-7 sm:w-7" strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs text-text-muted sm:text-sm">{title}</p>
        <p className="mt-0.5 text-xl font-semibold tracking-tight text-text-primary sm:mt-1 sm:text-2xl">
          {typeof value === "number" ? value.toLocaleString() : value}
        </p>
        {trend && (
          <p className="mt-1 flex items-center gap-1 text-xs">
            {trend.direction === "up" ? (
              <TrendingUp className="h-3.5 w-3.5 text-status-active" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-status-inactive" />
            )}
            <span
              className={cn(
                "font-medium",
                trend.direction === "up" ? "text-status-active" : "text-status-inactive",
              )}
            >
              {trend.value}
            </span>
            <span className="text-text-muted">{trend.label}</span>
          </p>
        )}
        {children}
      </div>
    </Card>
  );
}
