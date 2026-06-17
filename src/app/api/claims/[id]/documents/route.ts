import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import { getClaimById, getDocumentsForClaim } from "@/lib/mock/dataStore";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "document:read");
  if (denied) return denied;

  const { id } = await params;
  const claim = getClaimById(id);
  if (!claim) {
    return NextResponse.json(
      { error: "Claim not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const data = await getDocumentsForClaim(id);
  return NextResponse.json({ data });
}
