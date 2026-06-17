import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import { addComment, getComments } from "@/lib/mock/dataStore";
import type { PageComment } from "@/types";

type RouteParams = { params: Promise<{ id: string; page: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id, page } = await params;
  return NextResponse.json({
    data: getComments(id, Number.parseInt(page, 10)),
  });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { role, userId } = getRequestContext(request);
  const denied = requirePermission(role, "document:comment");
  if (denied) return denied;

  const { id, page } = await params;
  const body = (await request.json()) as { body: string; authorName?: string };

  const comment: PageComment = addComment({
    id: `cmt-${Date.now()}`,
    documentId: id,
    pageNumber: Number.parseInt(page, 10),
    body: body.body,
    authorId: userId,
    authorName: body.authorName ?? "Current User",
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json(comment, { status: 201 });
}
