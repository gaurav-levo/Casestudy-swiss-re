"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, FileText, Loader2, RotateCcw } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { AppShell } from "@/components/layout/AppShell";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useClaimQuery } from "@/hooks/useClaimsQuery";
import { formatBytes } from "@/lib/format";
import { DocumentListSidebar } from "@/components/document/DocumentListSidebar";
import { LargePdfViewer } from "@/components/document/LargePdfViewer";
import { apiFetch } from "@/lib/api/client";
import type { AsyncJob } from "@/types";
import { PageCommentsPanel } from "@/components/document/PageCommentsPanel";
import { JobProgressPanel } from "@/components/document/JobProgressPanel";
import { isApiError } from "@/lib/api/errors";
import { useToastStore } from "@/stores/toastStore";

type LoadStage = "metadata" | "documents" | "viewer";

function StageIndicator({ stage }: { stage: LoadStage }) {
  const steps: { key: LoadStage; label: string }[] = [
    { key: "metadata", label: "Claim metadata" },
    { key: "documents", label: "Document list" },
    { key: "viewer", label: "First page" },
  ];

  const currentIndex = steps.findIndex((s) => s.key === stage);

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-text-muted">
      {steps.map((step, index) => (
        <span key={step.key} className="inline-flex items-center gap-2">
          {index > 0 && <span className="text-border">→</span>}
          <span
            className={
              index <= currentIndex ? "font-medium text-text-secondary" : undefined
            }
          >
            {step.label}
            {index === currentIndex && (
              <Loader2 className="ml-1 inline h-3 w-3 animate-spin text-primary" />
            )}
          </span>
        </span>
      ))}
    </div>
  );
}

export function ClaimWorkspaceClient({ claimId }: { claimId: string }) {
  const searchParams = useSearchParams();
  const returnTo = searchParams.get("returnTo") ?? "/claims";

  const {
    data: claim,
    isLoading: claimLoading,
    error: claimError,
    refetch: refetchClaim,
  } = useClaimQuery(claimId);
  const queryClient = useQueryClient();
  const showToast = useToastStore((s) => s.show);

  const [selectedDocumentId, setSelectedDocumentId] = useState<string | undefined>();
  const [activePageNumber, setActivePageNumber] = useState<number | undefined>();
  const [opsNonce, setOpsNonce] = useState(0);
  const [mergeSelectedDocumentIds, setMergeSelectedDocumentIds] = useState<string[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [retryAction, setRetryAction] = useState<(() => void) | undefined>();
  const [loadStage, setLoadStage] = useState<LoadStage>("metadata");
  const [viewerReady, setViewerReady] = useState(false);

  useEffect(() => {
    setSelectedDocumentId(undefined);
    setMergeSelectedDocumentIds([]);
    setActivePageNumber(undefined);
    setActiveJobId(null);
    setRetryAction(undefined);
    setLoadStage("metadata");
    setViewerReady(false);
  }, [claimId]);

  useEffect(() => {
    if (claim) setLoadStage("documents");
  }, [claim]);

  useEffect(() => {
    if (selectedDocumentId) setLoadStage("viewer");
  }, [selectedDocumentId]);

  const runJob = useCallback(
    async (fn: () => Promise<AsyncJob>, retry: () => void) => {
      try {
        const job = await fn();
        setActiveJobId(job.id);
        setRetryAction(() => retry);
      } catch (error) {
        if (isApiError(error) && error.code !== "ABORTED") {
          showToast(error.message, "error");
        }
      }
    },
    [showToast],
  );

  const startSplit = useCallback(
    async (pages: number[]) => {
      if (!selectedDocumentId) return;
      await runJob(
        () =>
          apiFetch<AsyncJob>(`/api/documents/${selectedDocumentId}/split`, {
            method: "POST",
            body: JSON.stringify({ pages }),
          }),
        () => void startSplit(pages),
      );
    },
    [runJob, selectedDocumentId],
  );

  const startDeletePages = useCallback(
    async (pages: number[]) => {
      if (!selectedDocumentId) return;
      await runJob(
        () =>
          apiFetch<AsyncJob>(`/api/documents/${selectedDocumentId}/delete-pages`, {
            method: "POST",
            body: JSON.stringify({ pages }),
          }),
        () => void startDeletePages(pages),
      );
    },
    [runJob, selectedDocumentId],
  );

  const startMerge = useCallback(
    async (documentIds: string[]) => {
      await runJob(
        () =>
          apiFetch<AsyncJob>(`/api/documents/merge`, {
            method: "POST",
            body: JSON.stringify({ documentIds }),
          }),
        () => void startMerge(documentIds),
      );
    },
    [runJob],
  );

  const showStageIndicator =
    claimLoading || loadStage !== "viewer" || (selectedDocumentId && !viewerReady);

  return (
    <AppShell showHeader={false}>
      <div className="mb-6">
        <Link
          href={returnTo}
          className="inline-flex items-center gap-2 text-sm text-text-muted transition hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Claims
        </Link>
      </div>

      {showStageIndicator && <StageIndicator stage={loadStage} />}

      {claimError && (
        <Card className="mb-6 border-status-inactive-bg bg-status-inactive-bg/20 p-6 text-status-inactive">
          <p>Unable to load claim metadata.</p>
          <button
            type="button"
            onClick={() => void refetchClaim()}
            className="mt-3 inline-flex items-center gap-2 text-sm font-medium underline"
          >
            <RotateCcw className="h-4 w-4" />
            Retry
          </button>
        </Card>
      )}

      {claimLoading && !claim && (
        <Card className="mb-6 p-6">
          <div className="h-6 w-48 animate-pulse rounded bg-surface-muted" />
          <div className="mt-2 h-4 w-64 animate-pulse rounded bg-surface-muted" />
        </Card>
      )}

      {claim && (
        <div className="mb-4 sm:mb-6">
          <h1 className="text-xl font-semibold text-text-primary sm:text-2xl">
            {claim.claimNumber}
          </h1>
          <p className="mt-1 text-sm text-text-muted">{claim.policyholder}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,320px)_1fr]">
        <div className="space-y-6 lg:sticky lg:top-6 lg:self-start">
          {claim ? (
            <Card className="p-4 sm:p-6">
              <h2 className="font-semibold text-text-primary">Claim details</h2>
              <dl className="mt-4 space-y-4 text-sm">
                <div>
                  <dt className="text-text-muted">Status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={claim.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Channel</dt>
                  <dd className="mt-1 capitalize text-text-secondary">{claim.channel}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Assignee</dt>
                  <dd className="mt-1 text-text-secondary">
                    {claim.assigneeName ?? "Unassigned"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Documents</dt>
                  <dd className="mt-1 text-text-secondary">{claim.documentCount} files</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Total size</dt>
                  <dd className="mt-1 text-text-secondary">
                    {formatBytes(claim.totalDocumentBytes)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Priority</dt>
                  <dd className="mt-1 capitalize text-text-secondary">{claim.priority}</dd>
                </div>
              </dl>
            </Card>
          ) : (
            !claimError && (
              <Card className="p-4 sm:p-6">
                <div className="space-y-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="h-4 animate-pulse rounded bg-surface-muted" />
                  ))}
                </div>
              </Card>
            )
          )}

          <div className="lg:pr-2">
            <DocumentListSidebar
              claimId={claimId}
              selectedDocumentId={selectedDocumentId}
              onSelectDocumentId={setSelectedDocumentId}
              mergeSelectedDocumentIds={mergeSelectedDocumentIds}
              onToggleMergeSelectedDocumentId={(docId) => {
                setMergeSelectedDocumentIds((prev) => {
                  const exists = prev.includes(docId);
                  return exists ? prev.filter((d) => d !== docId) : [...prev, docId];
                });
              }}
              onDocumentsReady={() => {
                if (claim) setLoadStage("documents");
              }}
            />
          </div>
        </div>

        <section className="min-h-[420px]">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            <div>
              {activeJobId && (
                <JobProgressPanel
                  jobId={activeJobId}
                  onClose={() => setActiveJobId(null)}
                  retryAction={retryAction}
                  onCompleted={(job) => {
                    if (job.resultDocumentId) {
                      setSelectedDocumentId(job.resultDocumentId);
                    }
                    setMergeSelectedDocumentIds([]);
                    setOpsNonce((n) => n + 1);
                    setActiveJobId(null);
                    setRetryAction(undefined);
                    queryClient.invalidateQueries({ queryKey: ["claim-documents", claimId] });
                  }}
                />
              )}

              <div className={activeJobId ? "mt-4" : undefined}>
                {selectedDocumentId ? (
                  <LargePdfViewer
                    documentId={selectedDocumentId}
                    onActivePageChange={(pageNumber) => setActivePageNumber(pageNumber)}
                    onFirstPageRendered={() => setViewerReady(true)}
                    opsNonce={opsNonce}
                    onSplitRequested={startSplit}
                    onDeletePagesRequested={startDeletePages}
                    mergeSelectedDocumentIds={mergeSelectedDocumentIds}
                    onMergeRequested={startMerge}
                  />
                ) : (
                  <Card className="flex min-h-[420px] flex-col items-center justify-center p-10 text-center text-text-muted">
                    <FileText className="h-7 w-7" strokeWidth={1.5} />
                    <p className="mt-3 text-sm">
                      {loadStage === "documents"
                        ? "Loading documents…"
                        : "Choose a document to load pages."}
                    </p>
                  </Card>
                )}
              </div>
            </div>

            <div>
              <PageCommentsPanel
                documentId={selectedDocumentId}
                pageNumber={activePageNumber}
              />
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
