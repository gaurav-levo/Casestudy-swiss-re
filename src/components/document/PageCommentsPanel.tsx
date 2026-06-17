"use client";

import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Send } from "lucide-react";
import type { PageComment } from "@/types";
import { apiFetch } from "@/lib/api/client";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { usePageCommentsQuery } from "@/hooks/usePageCommentsQuery";

export function PageCommentsPanel({
  documentId,
  pageNumber,
}: {
  documentId?: string;
  pageNumber?: number;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");

  const { data: comments, isLoading, error, refetch } = usePageCommentsQuery({
    documentId,
    pageNumber,
  });

  const canPost = true; // PermissionGate controls UI interactivity.

  const postMutation = useMutation({
    mutationFn: (body: string) =>
      apiFetch<PageComment>(
        `/api/documents/${documentId}/pages/${pageNumber}/comments`,
        {
          method: "POST",
          body: JSON.stringify({ body }),
        },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["page-comments", documentId, pageNumber],
      });
      setDraft("");
    },
  });

  const header = useMemo(() => {
    if (!pageNumber) return "Page comments";
    return `Comments on Page ${pageNumber}`;
  }, [pageNumber]);

  return (
    <div className="rounded-2xl border border-border-light bg-white p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{header}</h3>
          <p className="mt-1 text-xs text-text-muted">
            {pageNumber ? "Threaded notes for adjudication evidence." : "Select a page in the viewer."}
          </p>
        </div>
      </div>

      {!documentId || !pageNumber ? (
        <div className="mt-4 text-sm text-text-muted">No page selected.</div>
      ) : (
        <>
          <div className="mt-4 max-h-72 space-y-3 overflow-auto pr-1">
            {isLoading && (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-10 animate-pulse rounded-xl bg-surface-muted" />
                ))}
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-status-inactive-bg bg-status-inactive-bg/20 p-3 text-sm text-status-inactive">
                Failed to load comments.{" "}
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="font-medium underline"
                >
                  Retry
                </button>
              </div>
            )}

            {!isLoading &&
              !error &&
              (comments?.length ?? 0) === 0 && (
                <div className="text-sm text-text-muted">No comments yet.</div>
              )}

            {!isLoading &&
              !error &&
              (comments ?? []).map((c) => (
                <CommentItem key={c.id} comment={c} />
              ))}
          </div>

          <div className="mt-4">
            <PermissionGate permission="document:comment" mode="disable">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Add a comment…"
                  className="w-full rounded-input border border-border bg-surface-muted px-3 py-2 text-sm outline-none focus:bg-white"
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                      if (!draft.trim()) return;
                      void postMutation.mutate(draft.trim());
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={postMutation.isPending || !draft.trim() || !canPost}
                  onClick={() => void postMutation.mutate(draft.trim())}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white hover:bg-primary/90 disabled:opacity-50"
                  aria-label="Send comment"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </PermissionGate>
            <p className="mt-2 text-[11px] text-text-muted">
              Tip: press Ctrl+Enter to submit.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function CommentItem({ comment }: { comment: PageComment }) {
  return (
    <div className="rounded-xl border border-border-light bg-surface-muted/60 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-text-secondary">
          {comment.authorName ?? "User"}
        </p>
        <p className="text-[11px] text-text-muted">
          {new Date(comment.createdAt).toLocaleString()}
        </p>
      </div>
      <p className="mt-2 text-sm text-text-secondary">{comment.body}</p>
    </div>
  );
}

