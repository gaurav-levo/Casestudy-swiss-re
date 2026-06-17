import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import { addAnnotation, getAnnotations } from "@/lib/mock/dataStore";
import type { Annotation } from "@/types";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  return NextResponse.json({ data: getAnnotations(id) });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const { role, userId } = getRequestContext(request);
  const denied = requirePermission(role, "document:annotate");
  if (denied) return denied;

  const { id } = await params;
  const body = (await request.json()) as Omit<Annotation, "id" | "documentId" | "authorId" | "createdAt">;

  const annotation = addAnnotation({
    id: `ann-${Date.now()}`,
    documentId: id,
    authorId: userId,
    createdAt: new Date().toISOString(),
    ...body,
  });

  return NextResponse.json(annotation, { status: 201 });
}
