import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import {
  getDocumentById,
  getPageMetadata,
} from "@/lib/mock/dataStore";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "document:read");
  if (denied) return denied;

  const { id } = await params;
  const document = await getDocumentById(id);

  if (!document) {
    return NextResponse.json(
      { error: "Document not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  return NextResponse.json({
    ...document,
    pages: await getPageMetadata(id),
  });
}
