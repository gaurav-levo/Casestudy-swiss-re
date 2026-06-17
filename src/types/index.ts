export type ClaimStatus = "open" | "in_review" | "pending_docs" | "closed" | "denied";
export type ClaimChannel = "email" | "sftp" | "portal" | "api";

export interface ClaimSummary {
  id: string;
  claimNumber: string;
  policyholder: string;
  status: ClaimStatus;
  channel: ClaimChannel;
  assigneeId: string | null;
  assigneeName: string | null;
  documentCount: number;
  totalDocumentBytes: number;
  priority: "low" | "medium" | "high";
  submittedAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ClaimsQueryParams {
  page?: number;
  pageSize?: number;
  sortBy?: keyof ClaimSummary;
  sortDir?: "asc" | "desc";
  status?: ClaimStatus;
  channel?: ClaimChannel;
  search?: string;
  assigneeId?: string;
}

export interface DocumentSummary {
  id: string;
  claimId: string;
  name: string;
  mimeType: string;
  pageCount: number;
  sizeBytes: number;
  version: number;
  uploadedAt: string;
  thumbnailUrl?: string;
}

export interface DocumentPageMeta {
  pageNumber: number;
  width: number;
  height: number;
  byteRange: { start: number; end: number };
}

export interface Annotation {
  id: string;
  documentId: string;
  pageNumber: number;
  type: "highlight" | "rectangle" | "text";
  x: number;
  y: number;
  width: number;
  height: number;
  content?: string;
  authorId: string;
  createdAt: string;
}

export interface PageComment {
  id: string;
  documentId: string;
  pageNumber: number;
  body: string;
  authorId: string;
  authorName: string;
  createdAt: string;
}

export type JobStatus = "queued" | "processing" | "completed" | "failed" | "cancelled";

export interface AsyncJob {
  id: string;
  type: "split" | "merge" | "delete_pages";
  status: JobStatus;
  progress: number;
  message?: string;
  resultDocumentId?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ApiError {
  error: string;
  code: string;
  details?: Record<string, string>;
}

export interface ClaimsStats {
  totalClaims: number;
  inReview: number;
  openClaims: number;
  activeNow: number;
  trends: {
    total: { value: string; direction: "up" | "down" };
    inReview: { value: string; direction: "up" | "down" };
    open: { value: string; direction: "up" | "down" };
  };
}
