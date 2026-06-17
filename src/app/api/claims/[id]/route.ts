import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import { getClaimById } from "@/lib/mock/dataStore";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: RouteParams) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "claim:read");
  if (denied) return denied;

  const { id } = await params;
  const claim = getClaimById(id);

  if (!claim) {
    return NextResponse.json(
      { error: "Claim not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  return NextResponse.json(claim);
}
