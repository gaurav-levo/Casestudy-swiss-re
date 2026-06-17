import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import type {
  Annotation,
  AsyncJob,
  ClaimSummary,
  ClaimsStats,
  DocumentPageMeta,
  DocumentSummary,
  PageComment,
  PaginatedResponse,
} from "@/types";

const STATUSES = ["open", "in_review", "pending_docs", "closed", "denied"] as const;
const CHANNELS = ["email", "sftp", "portal", "api"] as const;
const PRIORITIES = ["low", "medium", "high"] as const;
const ASSIGNEES = [
  { id: "user-adj-001", name: "Alex Adjuster" },
  { id: "user-adj-002", name: "Sam Supervisor" },
  { id: "user-adj-003", name: "Jordan Reviewer" },
  null,
] as const;

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateClaims(count: number): ClaimSummary[] {
  const rand = seededRandom(42);
  const claims: ClaimSummary[] = [];

  for (let i = 1; i <= count; i++) {
    const assignee = ASSIGNEES[Math.floor(rand() * ASSIGNEES.length)];
    const docCount = 1 + Math.floor(rand() * 8);
    claims.push({
      id: `claim-${String(i).padStart(5, "0")}`,
      claimNumber: `CLM-2025-${String(10000 + i)}`,
      policyholder: `Policyholder ${i}`,
      status: STATUSES[Math.floor(rand() * STATUSES.length)],
      channel: CHANNELS[Math.floor(rand() * CHANNELS.length)],
      assigneeId: assignee?.id ?? null,
      assigneeName: assignee?.name ?? null,
      documentCount: docCount,
      totalDocumentBytes: docCount * (50_000_000 + Math.floor(rand() * 950_000_000)),
      priority: PRIORITIES[Math.floor(rand() * PRIORITIES.length)],
      submittedAt: new Date(Date.now() - Math.floor(rand() * 90) * 86400000).toISOString(),
      updatedAt: new Date(Date.now() - Math.floor(rand() * 14) * 86400000).toISOString(),
    });
  }

  return claims;
}

let claimsCache: ClaimSummary[] | null = null;

export function getClaimsDataset(): ClaimSummary[] {
  if (!claimsCache) {
    claimsCache = generateClaims(20_000);
  }
  return claimsCache;
}

export function getClaimById(id: string): ClaimSummary | undefined {
  return getClaimsDataset().find((c) => c.id === id);
}

type SamplePdf = {
  bytes: Uint8Array;
  pageCount: number;
  sizeBytes: number;
};

let samplePdfPromise: Promise<SamplePdf> | null = null;

async function buildSamplePdf(): Promise<SamplePdf> {
  // A multi-page PDF so PDF.js has something meaningful to render lazily.
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const pageCount = 20;

  for (let p = 0; p < pageCount; p++) {
    const page = pdfDoc.addPage([612, 792]); // US Letter: 612x792 points
    const marginX = 48;
    const marginTop = 54;
    const lineHeight = 12;
    const fontSize = 10;

    const title = `Sample Evidence - Document Page ${p + 1}`;
    page.drawText(title, { x: marginX, y: 792 - marginTop, size: 14, font });

    let y = 792 - marginTop - 26;
    for (let i = 0; i < 42; i++) {
      page.drawText(`Evidence line ${i + 1} on page ${p + 1}`, {
        x: marginX,
        y,
        size: fontSize,
        font,
        color: rgb(0, 0, 0),
      });
      y -= lineHeight;
      if (y < 48) break;
    }
  }

  const bytes = await pdfDoc.save();
  return { bytes, pageCount, sizeBytes: bytes.byteLength };
}

async function getSamplePdf(): Promise<SamplePdf> {
  if (!samplePdfPromise) {
    samplePdfPromise = buildSamplePdf();
  }
  return samplePdfPromise;
}

export async function getSamplePdfBytes(): Promise<SamplePdf> {
  return getSamplePdf();
}

const extraDocumentsByClaimId = new Map<string, DocumentSummary[]>();

export function addExtraDocumentToClaim(document: DocumentSummary) {
  const list = extraDocumentsByClaimId.get(document.claimId) ?? [];
  // Replace if already exists.
  const withoutExisting = list.filter((d) => d.id !== document.id);
  extraDocumentsByClaimId.set(document.claimId, [...withoutExisting, document]);
}

export async function getDocumentsForClaim(
  claimId: string,
): Promise<DocumentSummary[]> {
  const claim = getClaimById(claimId);
  if (!claim) return [];

  const samplePdf = await getSamplePdf();

  const baseDocs = Array.from({ length: claim.documentCount }, (_, index) => ({
    id: `${claimId}-doc-${index + 1}`,
    claimId,
    name: `Claim-${claim.claimNumber}-Document-${index + 1}.pdf`,
    mimeType: "application/pdf",
    pageCount: samplePdf.pageCount,
    sizeBytes: samplePdf.sizeBytes,
    version: 1,
    uploadedAt: claim.submittedAt,
    thumbnailUrl: `/api/documents/${claimId}-doc-${index + 1}/thumbnail`,
  }));

  const extras = extraDocumentsByClaimId.get(claimId) ?? [];
  return [...baseDocs, ...extras];
}

export async function getDocumentById(
  documentId: string,
): Promise<DocumentSummary | undefined> {
  const claimId = documentId.split("-doc-")[0];
  const docs = await getDocumentsForClaim(claimId);
  return docs.find((d) => d.id === documentId);
}

export async function getPageMetadata(
  documentId: string,
): Promise<DocumentPageMeta[]> {
  const doc = await getDocumentById(documentId);
  if (!doc) return [];

  const bytesPerPage = Math.floor(doc.sizeBytes / doc.pageCount);
  return Array.from({ length: doc.pageCount }, (_, i) => ({
    pageNumber: i + 1,
    width: 612,
    height: 792,
    byteRange: {
      start: i * bytesPerPage,
      end: Math.min((i + 1) * bytesPerPage - 1, doc.sizeBytes - 1),
    },
  }));
}

const annotations = new Map<string, Annotation[]>();
const comments = new Map<string, PageComment[]>();
const jobs = new Map<string, AsyncJob>();

export function getAnnotations(documentId: string): Annotation[] {
  return annotations.get(documentId) ?? [];
}

export function addAnnotation(annotation: Annotation): Annotation {
  const list = annotations.get(annotation.documentId) ?? [];
  list.push(annotation);
  annotations.set(annotation.documentId, list);
  return annotation;
}

export function getComments(documentId: string, pageNumber?: number): PageComment[] {
  const all = comments.get(documentId) ?? [];
  return pageNumber ? all.filter((c) => c.pageNumber === pageNumber) : all;
}

export function addComment(comment: PageComment): PageComment {
  const list = comments.get(comment.documentId) ?? [];
  list.push(comment);
  comments.set(comment.documentId, list);
  return comment;
}

export function createJob(type: AsyncJob["type"]): AsyncJob {
  const job: AsyncJob = {
    id: `job-${Date.now()}`,
    type,
    status: "queued",
    progress: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  jobs.set(job.id, job);
  return job;
}

export function getJob(jobId: string): AsyncJob | undefined {
  return jobs.get(jobId);
}

export function updateJob(jobId: string, patch: Partial<AsyncJob>): AsyncJob | undefined {
  const job = jobs.get(jobId);
  if (!job) return undefined;
  const updated = { ...job, ...patch, updatedAt: new Date().toISOString() };
  jobs.set(jobId, updated);
  return updated;
}

export function queryClaims(params: {
  page: number;
  pageSize: number;
  sortBy?: keyof ClaimSummary;
  sortDir?: "asc" | "desc";
  status?: string;
  channel?: string;
  search?: string;
  assigneeId?: string;
}): PaginatedResponse<ClaimSummary> {
  let data = [...getClaimsDataset()];

  if (params.status) {
    data = data.filter((c) => c.status === params.status);
  }
  if (params.channel) {
    data = data.filter((c) => c.channel === params.channel);
  }
  if (params.assigneeId) {
    data = data.filter((c) => c.assigneeId === params.assigneeId);
  }
  if (params.search) {
    const q = params.search.toLowerCase();
    data = data.filter(
      (c) =>
        c.claimNumber.toLowerCase().includes(q) ||
        c.policyholder.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q),
    );
  }

  const sortBy = params.sortBy ?? "updatedAt";
  const sortDir = params.sortDir ?? "desc";
  data.sort((a, b) => {
    const av = a[sortBy];
    const bv = b[sortBy];
    if (av === bv) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    const cmp = av < bv ? -1 : 1;
    return sortDir === "asc" ? cmp : -cmp;
  });

  const total = data.length;
  const start = (params.page - 1) * params.pageSize;
  const slice = data.slice(start, start + params.pageSize);

  return {
    data: slice,
    page: params.page,
    pageSize: params.pageSize,
    total,
    totalPages: Math.ceil(total / params.pageSize),
  };
}

export function getClaimsStats(): ClaimsStats {
  const all = getClaimsDataset();
  const inReview = all.filter((c) => c.status === "in_review").length;
  const openClaims = all.filter((c) => c.status === "open").length;
  const activeNow = all.filter(
    (c) => c.status === "open" || c.status === "in_review",
  ).length;

  return {
    totalClaims: all.length,
    inReview,
    openClaims,
    activeNow,
    trends: {
      total: { value: "16%", direction: "up" },
      inReview: { value: "8%", direction: "up" },
      open: { value: "1%", direction: "down" },
    },
  };
}
