import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import {
  createJob,
  getDocumentById,
  getClaimById,
  addExtraDocumentToClaim,
  getPageMetadata,
  updateJob,
} from "@/lib/mock/dataStore";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "document:split");
  if (denied) return denied;

  const { id } = await params;
  const document = await getDocumentById(id);
  if (!document) {
    return NextResponse.json(
      { error: "Document not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const body = (await request.json()) as { pages?: number[] };
  const pages = body.pages ?? [];
  const claimId = id.split("-doc-")[0];
  const claim = getClaimById(claimId);
  const validPages = (await getPageMetadata(id)).map((p) => p.pageNumber);
  const invalid = pages.filter((p) => !validPages.includes(p));

  if (pages.length === 0 || invalid.length > 0) {
    return NextResponse.json(
      {
        error: "Invalid page selection",
        code: "VALIDATION_ERROR",
        details: { invalidPages: invalid.map(String) },
      },
      { status: 400 },
    );
  }

  const job = createJob("split");

  // Compute "result document" metadata so the sidebar updates when the job completes.
  const bytesPerPage = document.sizeBytes / document.pageCount;
  const newPageCount = pages.length;
  const newSizeBytes = Math.max(1, Math.floor(bytesPerPage * newPageCount));
  const nextVersion = document.version + 1;
  const uploadedAt = document.uploadedAt;
  const claimNumber = claim?.claimNumber ?? "UNKNOWN";

  // Simulate async processing
  setTimeout(() => updateJob(job.id, { status: "processing", progress: 25 }), 500);
  setTimeout(() => updateJob(job.id, { progress: 60 }), 1500);
  setTimeout(
    () => {
      const resultDocumentId = `${id}-split-${Date.now()}`;

      addExtraDocumentToClaim({
        id: resultDocumentId,
        claimId,
        name: `Claim-${claimNumber}-Split-Document.pdf`,
        mimeType: "application/pdf",
        pageCount: newPageCount,
        sizeBytes: newSizeBytes,
        version: nextVersion,
        uploadedAt,
        thumbnailUrl: `/api/documents/${resultDocumentId}/thumbnail`,
      });

      updateJob(job.id, {
        status: "completed",
        progress: 100,
        resultDocumentId,
        message: `Split ${pages.length} pages into new document`,
      });
    },
    3000,
  );

  return NextResponse.json(job, { status: 202 });
}
