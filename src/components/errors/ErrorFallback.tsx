"use client";

import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";

export function ErrorFallback({
  title = "Something went wrong",
  message,
  onReset,
  backHref,
  backLabel = "Go back",
}: {
  title?: string;
  message?: string;
  onReset?: () => void;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-border-light bg-white p-8 text-center">
      <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
      {message && (
        <p className="mt-2 max-w-md text-sm text-text-muted">{message}</p>
      )}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onReset && (
          <Button type="button" variant="primary" size="sm" onClick={onReset}>
            <RotateCcw className="h-4 w-4" />
            Try again
          </Button>
        )}
        {backHref && (
          <a
            href={backHref}
            className="inline-flex h-8 items-center justify-center rounded-lg bg-surface-muted px-3 text-sm font-medium text-text-secondary hover:bg-[#EEEEEE]"
          >
            {backLabel}
          </a>
        )}
      </div>
    </div>
  );
}
