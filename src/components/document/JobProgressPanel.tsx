"use client";

import { useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Loader2, RotateCcw, X } from "lucide-react";
import type { AsyncJob } from "@/types";
import { apiFetch } from "@/lib/api/client";
import { useJobQuery } from "@/hooks/useJobQuery";
import { cn } from "@/lib/utils";

export function JobProgressPanel({
  jobId,
  onClose,
  onCompleted,
  retryAction,
}: {
  jobId: string;
  onClose: () => void;
  onCompleted?: (job: AsyncJob) => void;
  retryAction?: () => void;
}) {
  const queryClient = useQueryClient();
  const completedRef = useRef(false);
  const { data: job, isLoading, error, refetch, isFetching } = useJobQuery(jobId);

  const cancelMutation = useMutation({
    mutationFn: () =>
      apiFetch<AsyncJob>(`/api/jobs/${jobId}`, { method: "DELETE" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job", jobId] });
    },
  });

  useEffect(() => {
    if (!job || completedRef.current) return;
    if (job.status === "completed") {
      completedRef.current = true;
      onCompleted?.(job);
    }
  }, [job, onCompleted]);

  if (isLoading || !job) {
    return (
      <div className="rounded-2xl border border-border-light bg-white p-4 shadow-soft">
        <div className="flex items-center gap-3">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <div>
            <p className="text-sm font-medium text-text-primary">Processing…</p>
            <p className="text-xs text-text-muted">Job status is being updated</p>
          </div>
        </div>
      </div>
    );
  }

  const isFailed = job.status === "failed";
  const isTerminal =
    job.status === "completed" ||
    job.status === "failed" ||
    job.status === "cancelled";

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white p-4 shadow-soft",
        isFailed
          ? "border-status-inactive-bg bg-status-inactive-bg/10"
          : "border-border-light",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-text-primary">
            {job.type.replaceAll("_", " ")} job
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Status:{" "}
            <span
              className={cn(
                "font-medium capitalize",
                isFailed && "text-status-inactive",
              )}
            >
              {job.status}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-text-muted hover:bg-surface-muted"
          aria-label="Close job panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {isFailed && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-status-inactive-bg/60 bg-status-inactive-bg/20 p-3 text-sm text-status-inactive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-medium">Job failed</p>
            <p className="mt-1 text-xs">
              {job.error ?? job.message ?? "The operation could not be completed."}
            </p>
          </div>
        </div>
      )}

      <div className="mt-3">
        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
          <div
            className={cn(
              "h-full transition-[width] duration-300",
              isFailed ? "bg-status-inactive" : "bg-primary",
            )}
            style={{ width: `${Math.max(0, Math.min(100, job.progress))}%` }}
          />
        </div>
        {job.message && !isFailed && (
          <p className="mt-2 text-xs text-text-muted">{job.message}</p>
        )}
        {error && (
          <p className="mt-2 text-xs text-status-inactive">
            Failed to load job status.{" "}
            <button
              type="button"
              onClick={() => void refetch()}
              className="font-medium underline"
            >
              Retry polling
            </button>
          </p>
        )}
        {isFetching && !error && !isTerminal && (
          <p className="mt-2 text-xs text-text-muted">Updating progress…</p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={
            (job.status !== "processing" && job.status !== "queued") ||
            cancelMutation.isPending
          }
          onClick={() => cancelMutation.mutate()}
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface-muted px-3 py-2 text-sm text-text-secondary hover:bg-white disabled:opacity-50"
        >
          <X className="h-4 w-4" />
          Cancel
        </button>

        {(isFailed || error) && retryAction && (
          <button
            type="button"
            onClick={retryAction}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90"
          >
            <RotateCcw className="h-4 w-4" />
            Retry operation
          </button>
        )}
      </div>
    </div>
  );
}
