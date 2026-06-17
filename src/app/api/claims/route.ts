import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  parseIntParam,
  requirePermission,
} from "@/lib/api/requestContext";
import { queryClaims } from "@/lib/mock/dataStore";
import type { ClaimSummary } from "@/types";

export async function GET(request: NextRequest) {
  const { role } = getRequestContext(request);
  const denied = requirePermission(role, "claim:read");
  if (denied) return denied;

  const { searchParams } = request.nextUrl;
  const page = parseIntParam(searchParams.get("page"), 1);
  const pageSize = Math.min(parseIntParam(searchParams.get("pageSize"), 50), 200);
  const sortBy = (searchParams.get("sortBy") ?? "updatedAt") as keyof ClaimSummary;
  const sortDir = (searchParams.get("sortDir") ?? "desc") as "asc" | "desc";

  const result = queryClaims({
    page,
    pageSize,
    sortBy,
    sortDir,
    status: searchParams.get("status") ?? undefined,
    channel: searchParams.get("channel") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    assigneeId: searchParams.get("assigneeId") ?? undefined,
  });

  return NextResponse.json(result);
}
