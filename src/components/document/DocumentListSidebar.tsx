"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { DocumentSummary } from "@/types";
import { useClaimDocumentsQuery } from "@/hooks/useDocumentsQuery";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { can } from "@/lib/auth/rbac";

export function DocumentListSidebar({
  claimId,
  selectedDocumentId,
  onSelectDocumentId,
  mergeSelectedDocumentIds,
  onToggleMergeSelectedDocumentId,
  onDocumentsReady,
}: {
  claimId: string;
  selectedDocumentId?: string;
  onSelectDocumentId: (documentId: string) => void;
  mergeSelectedDocumentIds: string[];
  onToggleMergeSelectedDocumentId: (documentId: string) => void;
  onDocumentsReady?: () => void;
}) {
  const { data, isLoading, error, refetch, isFetching } = useClaimDocumentsQuery(claimId);
  const docs = useMemo(() => data ?? [], [data]);
  const [localSelected, setLocalSelected] = useState<string | undefined>(selectedDocumentId);

  const role = useAuthStore((s) => s.role);
  const canMerge = can(role, "document:merge");

  useEffect(() => {
    setLocalSelected(selectedDocumentId);
  }, [selectedDocumentId]);

  useEffect(() => {
    if (docs.length > 0) {
      onDocumentsReady?.();
    }
  }, [docs.length, onDocumentsReady]);

  useEffect(() => {
    if (!localSelected && docs.length > 0) {
      setLocalSelected(docs[0].id);
      onSelectDocumentId(docs[0].id);
    }
  }, [docs, localSelected, onSelectDocumentId]);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-text-primary">Documents</h2>
        <p className="mt-1 text-sm text-text-muted">
          Select a document to view evidence pages.
        </p>
      </div>

      <div className="flex-1 overflow-auto rounded-2xl border border-border-light bg-surface p-2">
        {isLoading && (
          <div className="space-y-2 p-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-16 animate-pulse rounded-xl bg-surface-muted"
              />
            ))}
          </div>
        )}

        {error && (
          <div className="p-4 text-sm text-status-inactive">
            <p>Could not load documents.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-2 inline-flex items-center gap-2 font-medium underline"
            >
              <RotateCcw className="h-4 w-4" />
              Retry
            </button>
          </div>
        )}

        {!isLoading &&
          !error &&
          docs.map((doc) => (
            <DocumentRow
              key={doc.id}
              doc={doc}
              active={doc.id === localSelected}
              mergeChecked={mergeSelectedDocumentIds.includes(doc.id)}
              mergeDisabled={!canMerge}
              onToggleMerge={() => onToggleMergeSelectedDocumentId(doc.id)}
              onClick={() => {
                setLocalSelected(doc.id);
                onSelectDocumentId(doc.id);
              }}
            />
          ))}

        {isFetching && !isLoading && !error && (
          <p className="px-2 py-1 text-xs text-text-muted">Refreshing documents…</p>
        )}
      </div>
    </div>
  );
}

function DocumentRow({
  doc,
  active,
  mergeChecked,
  mergeDisabled,
  onToggleMerge,
  onClick,
}: {
  doc: DocumentSummary;
  active: boolean;
  mergeChecked: boolean;
  mergeDisabled: boolean;
  onToggleMerge: () => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full rounded-xl border px-3 py-3 text-left transition",
        active
          ? "border-primary bg-primary-light"
          : "border-border-light bg-surface hover:bg-surface-muted/60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-text-secondary">
            {doc.name}
          </p>
          <p className="mt-1 text-xs text-text-muted">
            {doc.pageCount} pages · {formatBytes(doc.sizeBytes)}
          </p>
        </div>

        <div className="flex items-start pt-0.5">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={mergeChecked}
              disabled={mergeDisabled}
              onChange={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleMerge();
              }}
              onClick={(e) => {
                e.stopPropagation();
              }}
              className="h-4 w-4"
            />
          </label>
        </div>
      </div>
    </button>
  );
}
