"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { formatCompactCount } from "@/lib/format";
import { cn } from "@/lib/utils";

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function getPageItems(
  current: number,
  total: number,
  compact: boolean,
): (number | "ellipsis")[] {
  if (total <= 1) return total === 0 ? [] : [1];

  if (compact) {
    if (total <= 3) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    if (current === 1) return [1, 2, "ellipsis", total];
    if (current === total) return [1, "ellipsis", total - 1, total];
    return [1, "ellipsis", current, "ellipsis", total];
  }

  if (total <= 6) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 4) {
    return [1, 2, 3, 4, "ellipsis", total];
  }

  if (current >= total - 3) {
    return [1, "ellipsis", total - 3, total - 2, total - 1, total];
  }

  return [1, "ellipsis", current - 1, current, current + 1, "ellipsis", total];
}

export function Pagination({
  page,
  pageSize,
  total,
  totalPages,
  onPageChange,
  className,
}: PaginationProps) {
  const isCompact = useMediaQuery("(max-width: 639px)");
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const items = getPageItems(page, totalPages, isCompact);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-4 px-4 py-4 sm:flex-row sm:px-6 sm:py-5",
        className,
      )}
    >
      <p className="text-center text-xs text-text-muted sm:text-left sm:text-sm">
        Showing data {start} to {end} of {formatCompactCount(total)} entries
      </p>

      <div className="flex max-w-full items-center gap-1 overflow-x-auto pb-1 sm:gap-1.5 sm:pb-0">
        <PaginationButton
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2} />
        </PaginationButton>

        {items.map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              className="flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md bg-[#F5F5F5] px-1 text-sm text-text-secondary"
            >
              ..
            </span>
          ) : (
            <PaginationButton
              key={item}
              active={page === item}
              onClick={() => onPageChange(item)}
              aria-label={`Page ${item}`}
              aria-current={page === item ? "page" : undefined}
            >
              {item}
            </PaginationButton>
          ),
        )}

        <PaginationButton
          aria-label="Next page"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <ChevronRight className="h-3.5 w-3.5" strokeWidth={2} />
        </PaginationButton>
      </div>
    </div>
  );
}

function PaginationButton({
  children,
  active,
  disabled,
  onClick,
  ...props
}: {
  children: React.ReactNode;
  active?: boolean;
  disabled?: boolean;
  onClick?: () => void;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-8 min-w-8 shrink-0 items-center justify-center rounded-md px-1.5 text-sm font-medium transition",
        active
          ? "bg-primary text-white shadow-sm"
          : "bg-[#F5F5F5] text-text-secondary hover:bg-[#EEEEEE]",
        disabled && "cursor-not-allowed opacity-40 hover:bg-[#F5F5F5]",
      )}
      {...props}
    >
      {children}
    </button>
  );
}
