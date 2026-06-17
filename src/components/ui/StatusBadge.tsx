import type { ClaimStatus } from "@/types";
import { cn } from "@/lib/utils";

const STATUS_CONFIG: Record<
  ClaimStatus,
  { label: string; variant: "active" | "inactive" | "neutral" }
> = {
  open: { label: "Open", variant: "active" },
  in_review: { label: "In Review", variant: "neutral" },
  pending_docs: { label: "Pending Docs", variant: "neutral" },
  closed: { label: "Closed", variant: "inactive" },
  denied: { label: "Denied", variant: "inactive" },
};

const VARIANT_STYLES = {
  active: "bg-status-active-bg text-status-active",
  inactive: "bg-status-inactive-bg text-status-inactive",
  neutral: "bg-primary-light text-primary",
};

interface StatusBadgeProps {
  status: ClaimStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-badge px-2.5 py-1 text-xs font-medium",
        VARIANT_STYLES[config.variant],
        className,
      )}
    >
      {config.label}
    </span>
  );
}
