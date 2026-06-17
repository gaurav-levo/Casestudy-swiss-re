import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import {
  addExtraDocumentToClaim,
  createJob,
  getClaimById,
  getDocumentById,
  getPageMetadata,
  updateJob,
} from "@/lib/mock/dataStore";

type RouteParams = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "document:delete");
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

  const claimId = id.split("-doc-")[0];
  const claim = getClaimById(claimId);
  const claimNumber = claim?.claimNumber ?? "UNKNOWN";

  const newPageCount = Math.max(1, document.pageCount - pages.length);
  const bytesPerPage = document.sizeBytes / document.pageCount;
  const newSizeBytes = Math.max(1, Math.floor(bytesPerPage * newPageCount));
  const nextVersion = document.version + 1;
  const uploadedAt = document.uploadedAt;

  const job = createJob("delete_pages");

  // Simulate async processing + register result doc
  setTimeout(() => updateJob(job.id, { status: "processing", progress: 18 }), 500);
  setTimeout(() => updateJob(job.id, { progress: 60 }), 1600);
  setTimeout(
    () => {
      const resultDocumentId = `${id}-delete-${Date.now()}`;
      addExtraDocumentToClaim({
        id: resultDocumentId,
        claimId,
        name: `Claim-${claimNumber}-Document-Deleted.pdf`,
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
        message: `Deleted ${pages.length} pages`,
      });
    },
    3200,
  );

  return NextResponse.json(job, { status: 202 });
}

