"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, RotateCcw } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PDFDocumentProxy } from "pdfjs-dist/types/src/display/api";
import { apiFetch } from "@/lib/api/client";
import type { Annotation } from "@/types";
import { useAuthStore } from "@/stores/authStore";
import { can } from "@/lib/auth/rbac";
import { useDocumentAnnotationsQuery } from "@/hooks/useDocumentAnnotationsQuery";

type ToolMode = "pan" | "rectangle" | "highlight" | "note";

type LargePdfViewerProps = {
  documentId: string;
  /** Called when a page becomes visible in the viewport (for page comments). */
  onActivePageChange?: (pageNumber: number) => void;
  /** Called once when the first page canvas has rendered. */
  onFirstPageRendered?: () => void;
  onSplitRequested?: (pages: number[]) => void;
  onDeletePagesRequested?: (pages: number[]) => void;
  mergeSelectedDocumentIds?: string[];
  onMergeRequested?: (documentIds: string[]) => void;
  /** Used to reset viewer selection states after an async operation completes. */
  opsNonce?: number;
};

type LoadState =
  | { status: "idle" }
  | { status: "loading"; progress: number }
  | { status: "cancelled" }
  | { status: "error"; message: string };

export function LargePdfViewer({
  documentId,
  onActivePageChange,
  onFirstPageRendered,
  onSplitRequested,
  onDeletePagesRequested,
  mergeSelectedDocumentIds = [],
  onMergeRequested,
  opsNonce,
}: LargePdfViewerProps) {
  const [loadState, setLoadState] = useState<LoadState>({ status: "idle" });
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [scale, setScale] = useState(1.2);
  const [renderEpoch, setRenderEpoch] = useState(0);

  const role = useAuthStore((s) => s.role);
  const canAnnotate = can(role, "document:annotate");
  const canSplit = can(role, "document:split");
  const canMerge = can(role, "document:merge");
  const canDelete = can(role, "document:delete");

  const [toolMode, setToolMode] = useState<ToolMode>("pan");
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());

  const queryClient = useQueryClient();
  const {
    data: annotations = [],
  } = useDocumentAnnotationsQuery(documentId);

  const addAnnotationMutation = useMutation({
    mutationFn: (payload: Omit<
      Annotation,
      "id" | "documentId" | "authorId" | "createdAt"
    >) =>
      apiFetch<Annotation>(`/api/documents/${documentId}/annotations`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["document-annotations", documentId],
      });
    },
  });

  const createAnnotation = useCallback(
    (payload: Omit<Annotation, "id" | "documentId" | "authorId" | "createdAt">) => {
      if (!canAnnotate) return;
      addAnnotationMutation.mutate(payload);
    },
    [addAnnotationMutation, canAnnotate],
  );

  const togglePageSelected = useCallback((pageNumber: number) => {
    setSelectedPages((prev) => {
      const next = new Set(prev);
      if (next.has(pageNumber)) next.delete(pageNumber);
      else next.add(pageNumber);
      return next;
    });
  }, []);

  const loadingTaskRef = useRef<any>(null);
  const cancelledRef = useRef(false);

  const renderedPagesRef = useRef<Set<number>>(new Set());
  const renderingPagesRef = useRef<Set<number>>(new Set());

  const contentUrl = useMemo(
    () => `/api/documents/${documentId}/content`,
    [documentId],
  );

  const resetRenderState = useCallback(() => {
    renderedPagesRef.current.clear();
    renderingPagesRef.current.clear();
  }, []);

  const loadPdf = useCallback(async () => {
    cancelledRef.current = false;
    resetRenderState();
    setPdfDoc(null);
    setLoadState({ status: "loading", progress: 0 });

    try {
      // pdfjs-dist is heavy; dynamic import keeps initial bundle smaller.
      const pdfjsLib: any = await import("pdfjs-dist/build/pdf.mjs");

      // Point worker to a bundled worker for correct parsing in the browser.
      const workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
      ).toString();
      pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;

      const loadingTask = pdfjsLib.getDocument({
        url: contentUrl,
        withCredentials: false,
      });
      loadingTaskRef.current = loadingTask;

      loadingTask.onProgress = (p: any) => {
        if (cancelledRef.current) return;
        const progress =
          p?.total && p?.loaded ? Math.round((p.loaded / p.total) * 100) : 0;
        setLoadState({ status: "loading", progress });
      };

      const pdf = await loadingTask.promise;
      if (cancelledRef.current) return;
      setPdfDoc(pdf);
      setLoadState({ status: "idle" });
    } catch (e: any) {
      if (cancelledRef.current) {
        setLoadState({ status: "cancelled" });
        return;
      }
      setLoadState({
        status: "error",
        message: e?.message ?? "Failed to load document",
      });
    }
  }, [contentUrl, resetRenderState]);

  useEffect(() => {
    if (!documentId) return;
    void loadPdf();
    return () => {
      cancelledRef.current = true;
      try {
        loadingTaskRef.current?.destroy?.();
      } catch {
        // ignore
      }
    };
  }, [documentId, loadPdf]);

  useEffect(() => {
    setToolMode("pan");
    setSelectionMode(false);
    setSelectedPages(new Set());
  }, [documentId, opsNonce]);

  const numPages = pdfDoc?.numPages ?? 0;
  const pages = useMemo(() => Array.from({ length: numPages }, (_, i) => i + 1), [numPages]);

  const renderPage = useCallback(
    async (pageNumber: number) => {
      if (!pdfDoc) return;
      if (cancelledRef.current) return;
      if (renderedPagesRef.current.has(pageNumber)) return;
      if (renderingPagesRef.current.has(pageNumber)) return;

      renderingPagesRef.current.add(pageNumber);

      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelledRef.current) return;

        const viewport = page.getViewport({ scale });
        const canvas = document.getElementById(
          `pdf-page-canvas-${documentId}-${pageNumber}`,
        ) as HTMLCanvasElement | null;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        // Ensure CSS pixels match the PDF canvas pixels for accurate overlay positioning.
        canvas.style.width = `${canvas.width}px`;
        canvas.style.height = `${canvas.height}px`;

        await page.render({ canvasContext: ctx, canvas, viewport }).promise;

        if (cancelledRef.current) return;
        renderedPagesRef.current.add(pageNumber);
        if (pageNumber === 1) {
          onFirstPageRendered?.();
        }
      } finally {
        renderingPagesRef.current.delete(pageNumber);
      }
    },
    [pdfDoc, scale, documentId, onFirstPageRendered],
  );

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    try {
      loadingTaskRef.current?.destroy?.();
    } catch {
      // ignore
    }
    setPdfDoc(null);
    setLoadState({ status: "cancelled" });
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-text-primary">Document viewer</h2>
          <p className="mt-1 text-sm text-text-muted">
            Lazy-rendering visible pages for better memory footprint.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {loadState.status === "loading" && (
            <div className="inline-flex items-center gap-2 rounded-xl border border-border-light bg-white px-3 py-2 text-sm text-text-muted">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              {loadState.progress}% loaded
              <button
                type="button"
                onClick={cancel}
                className="ml-2 rounded-lg border border-border-light bg-surface-muted px-2 py-1 text-xs text-text-secondary hover:bg-white"
              >
                Cancel
              </button>
            </div>
          )}

          {(loadState.status === "cancelled" || loadState.status === "error") && (
            <button
              type="button"
              onClick={() => void loadPdf()}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90"
            >
              <RotateCcw className="h-4 w-4" />
              Retry
            </button>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !selectionMode;
              setSelectionMode(next);
              if (next) {
                setToolMode("pan");
              }
              // Keep selectedPages as-is so user can toggle preview quickly.
            }}
            className={[
              "rounded-lg border px-3 py-2 text-sm",
              selectionMode
                ? "border-primary bg-surface-muted text-text-primary"
                : "border-border-light bg-white text-text-secondary hover:bg-surface-muted",
            ].join(" ")}
          >
            Select pages
            <span className="ml-2 rounded-md bg-surface-muted px-2 py-0.5 text-xs font-medium text-text-secondary">
              {selectedPages.size}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <ToolModeButton
            label="Pan"
            mode="pan"
            active={toolMode === "pan"}
            disabled={selectionMode}
            onClick={() => setToolMode("pan")}
          />
          <ToolModeButton
            label="Rectangle"
            mode="rectangle"
            active={toolMode === "rectangle"}
            disabled={selectionMode || !canAnnotate}
            onClick={() => setToolMode("rectangle")}
          />
          <ToolModeButton
            label="Highlight"
            mode="highlight"
            active={toolMode === "highlight"}
            disabled={selectionMode || !canAnnotate}
            onClick={() => setToolMode("highlight")}
          />
          <ToolModeButton
            label="Note"
            mode="note"
            active={toolMode === "note"}
            disabled={selectionMode || !canAnnotate}
            onClick={() => setToolMode("note")}
          />
        </div>

        <div className="flex items-center gap-2">
          {selectionMode && canSplit && onSplitRequested && selectedPages.size > 0 && (
            <button
              type="button"
              onClick={() => {
                const pages = Array.from(selectedPages).sort((a, b) => a - b);
                onSplitRequested(pages);
                setToolMode("pan");
                setSelectionMode(false);
                setSelectedPages(new Set());
              }}
              className="inline-flex rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white hover:bg-primary/90"
            >
              Split
            </button>
          )}

          {selectionMode && canDelete && onDeletePagesRequested && selectedPages.size > 0 && (
            <button
              type="button"
              onClick={() => {
                const pages = Array.from(selectedPages).sort((a, b) => a - b);
                onDeletePagesRequested(pages);
                setToolMode("pan");
                setSelectionMode(false);
                setSelectedPages(new Set());
              }}
              className="inline-flex rounded-lg bg-danger px-3 py-2 text-sm font-medium text-white hover:bg-danger/90"
            >
              Delete
            </button>
          )}

          {canMerge && onMergeRequested && mergeSelectedDocumentIds.length >= 2 && !selectionMode && (
            <button
              type="button"
              onClick={() => onMergeRequested(mergeSelectedDocumentIds)}
              className="inline-flex rounded-lg border border-border-light bg-white px-3 py-2 text-sm font-medium text-text-primary hover:bg-surface-muted"
            >
              Merge
            </button>
          )}
        </div>
      </div>

      {loadState.status === "error" && (
        <div className="rounded-2xl border border-status-inactive-bg bg-status-inactive-bg/20 p-4 text-status-inactive">
          {loadState.message}
        </div>
      )}

      <div className="relative flex-1 overflow-auto rounded-2xl border border-border-light bg-white">
        {pdfDoc ? (
          <div className="mx-auto max-w-3xl px-4 py-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm text-text-muted">
                {numPages} pages
              </p>
              <label className="flex items-center gap-2 text-sm text-text-muted">
                <span className="shrink-0">Zoom</span>
                <input
                  type="range"
                  min={0.9}
                  max={1.8}
                  step={0.05}
                  value={scale}
                  onChange={(e) => {
                    setScale(Number(e.target.value));
                    resetRenderState();
                    setRenderEpoch((n) => n + 1);
                  }}
                />
                <span className="w-10 text-right tabular-nums">{Math.round(scale * 100)}%</span>
              </label>
            </div>

            <div className="space-y-6">
              {pages.map((pageNumber) => (
                <LazyPdfPage
                  key={`${renderEpoch}-${pageNumber}`}
                  pageNumber={pageNumber}
                  documentId={documentId}
                  renderPage={renderPage}
                  pageAnnotations={annotations.filter((a) => a.pageNumber === pageNumber)}
                  pageSelectionMode={selectionMode}
                  selectedPages={selectedPages}
                  onTogglePageSelected={togglePageSelected}
                  toolMode={toolMode}
                  canAnnotate={canAnnotate}
                  onCreateAnnotation={createAnnotation}
                  onActivePageChange={onActivePageChange}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className="flex min-h-[260px] flex-col items-center justify-center p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
            <p className="mt-3 text-sm text-text-muted">
              {loadState.status === "cancelled" ? "Load cancelled." : "Preparing document…"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function ToolModeButton({
  label,
  active,
  disabled,
  onClick,
}: {
  label: string;
  mode: ToolMode;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={[
        "rounded-lg border px-3 py-2 text-sm font-medium",
        active
          ? "border-primary bg-surface-muted text-text-primary"
          : "border-border-light bg-white text-text-secondary hover:bg-surface-muted",
        disabled ? "cursor-not-allowed opacity-50" : "",
      ].join(" ")}
    >
      {label}
    </button>
  );
}

function LazyPdfPage({
  pageNumber,
  documentId,
  renderPage,
  pageAnnotations,
  pageSelectionMode,
  selectedPages,
  onTogglePageSelected,
  toolMode,
  canAnnotate,
  onCreateAnnotation,
  onActivePageChange,
}: {
  pageNumber: number;
  documentId: string;
  renderPage: (pageNumber: number) => Promise<void>;
  pageAnnotations: Annotation[];
  pageSelectionMode: boolean;
  selectedPages: Set<number>;
  onTogglePageSelected: (pageNumber: number) => void;
  toolMode: ToolMode;
  canAnnotate: boolean;
  onCreateAnnotation: (
    payload: Omit<
      Annotation,
      "id" | "documentId" | "authorId" | "createdAt"
    >,
  ) => void;
  onActivePageChange?: (pageNumber: number) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const hasRenderedRef = useRef(false);
  const overlayRef = useRef<HTMLDivElement | null>(null);

  const [draft, setDraft] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            onActivePageChange?.(pageNumber);
            if (!hasRenderedRef.current) {
              hasRenderedRef.current = true;
              void renderPage(pageNumber);
            }
          }
        }
      },
      { root: null, rootMargin: "400px 0px", threshold: 0.01 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [pageNumber, renderPage, onActivePageChange]);

  const drawingEnabled =
    canAnnotate &&
    !pageSelectionMode &&
    (toolMode === "rectangle" || toolMode === "highlight" || toolMode === "note");

  const handlePointerDown = (e: any) => {
    if (!drawingEnabled) return;
    if (toolMode === "note") {
      const rect = overlayRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;
      const clampedX = Math.max(0, Math.min(1, x));
      const clampedY = Math.max(0, Math.min(1, y));

      const content = window.prompt("Note content")?.trim();
      if (!content) return;

      onCreateAnnotation({
        pageNumber,
        type: "text",
        x: clampedX,
        y: clampedY,
        width: 0.12,
        height: 0.05,
        content,
      });
      return;
    }

    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const clampedX = Math.max(0, Math.min(1, x));
    const clampedY = Math.max(0, Math.min(1, y));
    dragStartRef.current = { x: clampedX, y: clampedY };
    setDraft({
      x: clampedX,
      y: clampedY,
      width: 0,
      height: 0,
    });
  };

  const handlePointerMove = (e: any) => {
    if (!drawingEnabled) return;
    if (!dragStartRef.current) return;
    if (!overlayRef.current) return;

    const rect = overlayRef.current.getBoundingClientRect();
    const curX = (e.clientX - rect.left) / rect.width;
    const curY = (e.clientY - rect.top) / rect.height;
    const x2 = Math.max(0, Math.min(1, curX));
    const y2 = Math.max(0, Math.min(1, curY));

    const start = dragStartRef.current;
    const x = Math.min(start.x, x2);
    const y = Math.min(start.y, y2);
    const width = Math.abs(start.x - x2);
    const height = Math.abs(start.y - y2);

    setDraft({ x, y, width, height });
  };

  const handlePointerUp = () => {
    if (!drawingEnabled) return;
    if (!draft) return;
    if (toolMode !== "rectangle" && toolMode !== "highlight") return;
    if (draft.width < 0.01 || draft.height < 0.01) {
      setDraft(null);
      dragStartRef.current = null;
      return;
    }

    onCreateAnnotation({
      pageNumber,
      type: toolMode === "rectangle" ? "rectangle" : "highlight",
      x: draft.x,
      y: draft.y,
      width: draft.width,
      height: draft.height,
    });

    setDraft(null);
    dragStartRef.current = null;
  };

  return (
    <div ref={wrapperRef} className="flex justify-center">
      <div className="relative">
        <canvas
          id={`pdf-page-canvas-${documentId}-${pageNumber}`}
          className="max-w-full rounded-lg bg-white shadow-soft"
        />

        {/* Existing annotations (read-only render). */}
        {pageAnnotations.length > 0 && (
          <div className="pointer-events-none absolute inset-0 z-10">
            {pageAnnotations.map((a) => (
              <div
                key={a.id}
                className={[
                  "absolute",
                  a.type === "highlight"
                    ? "border border-primary/30 bg-primary/20"
                    : a.type === "rectangle"
                      ? "border border-primary/70 bg-primary/10"
                      : "",
                ].join(" ")}
                style={{
                  left: `${a.x * 100}%`,
                  top: `${a.y * 100}%`,
                  width: `${a.width * 100}%`,
                  height: `${a.height * 100}%`,
                }}
              >
                {a.type === "text" && (
                  <div className="flex h-full w-full items-start justify-start rounded-md bg-surface-muted/80 p-1 text-[11px] text-text-secondary">
                    {a.content ?? ""}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Selection UI (split/delete). */}
        {pageSelectionMode && (
          <div className="absolute left-2 top-2 z-30 pointer-events-auto">
            <label className="flex items-center gap-2 rounded-lg bg-white/90 px-2 py-1 shadow-sm">
              <input
                type="checkbox"
                checked={selectedPages.has(pageNumber)}
                onChange={() => onTogglePageSelected(pageNumber)}
              />
              <span className="text-[11px] font-medium text-text-secondary">
                Page {pageNumber}
              </span>
            </label>
          </div>
        )}

        {/* Drawing interaction layer. */}
        {drawingEnabled && (
          <div
            ref={overlayRef}
            className="absolute inset-0 z-20 cursor-crosshair"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            {draft && (
              <div
                className={[
                  "absolute",
                  toolMode === "highlight"
                    ? "border border-primary/40 bg-primary/25"
                    : "border border-primary/80 bg-primary/10",
                ].join(" ")}
                style={{
                  left: `${draft.x * 100}%`,
                  top: `${draft.y * 100}%`,
                  width: `${draft.width * 100}%`,
                  height: `${draft.height * 100}%`,
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

