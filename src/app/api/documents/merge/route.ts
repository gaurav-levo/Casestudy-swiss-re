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
  updateJob,
} from "@/lib/mock/dataStore";

export async function POST(request: NextRequest) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "document:merge");
  if (denied) return denied;

  const body = (await request.json()) as { documentIds?: string[] };
  const documentIds = body.documentIds ?? [];

  if (documentIds.length < 2) {
    return NextResponse.json(
      {
        error: "At least two documents required",
        code: "VALIDATION_ERROR",
      },
      { status: 400 },
    );
  }

  const docs = await Promise.all(
    documentIds.map(async (docId) => getDocumentById(docId)),
  );
  const missing = docs.filter((d) => !d);
  if (missing.length > 0) {
    return NextResponse.json(
      { error: "One or more documents not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const claimId = documentIds[0].split("-doc-")[0];
  const claim = getClaimById(claimId);
  const claimNumber = claim?.claimNumber ?? "UNKNOWN";
  const uploadedAt = claim?.submittedAt ?? new Date().toISOString();
  const totalPageCount = (docs as any[]).reduce(
    (sum, d) => sum + (d.pageCount as number),
    0,
  );
  const totalSizeBytes = (docs as any[]).reduce(
    (sum, d) => sum + (d.sizeBytes as number),
    0,
  );
  const nextVersion = Math.max(...(docs as any[]).map((d) => d.version as number)) + 1;

  const job = createJob("merge");

  setTimeout(() => updateJob(job.id, { status: "processing", progress: 20 }), 500);
  setTimeout(() => updateJob(job.id, { progress: 75 }), 2000);
  setTimeout(
    () => {
      const resultDocumentId = `merged-${Date.now()}`;

      addExtraDocumentToClaim({
        id: resultDocumentId,
        claimId,
        name: `Claim-${claimNumber}-Merged-Document.pdf`,
        mimeType: "application/pdf",
        pageCount: totalPageCount,
        sizeBytes: totalSizeBytes,
        version: nextVersion,
        uploadedAt,
        thumbnailUrl: `/api/documents/${resultDocumentId}/thumbnail`,
      });

      updateJob(job.id, {
        status: "completed",
        progress: 100,
        resultDocumentId,
        message: `Merged ${documentIds.length} documents`,
      });
    },
    4000,
  );

  return NextResponse.json(job, { status: 202 });
}
