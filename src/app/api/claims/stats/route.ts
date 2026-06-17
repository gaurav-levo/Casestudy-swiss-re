import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import { getClaimsStats } from "@/lib/mock/dataStore";

export async function GET(request: NextRequest) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "claim:read");
  if (denied) return denied;

  return NextResponse.json(getClaimsStats());
}
