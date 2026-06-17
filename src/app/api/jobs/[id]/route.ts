import { NextRequest, NextResponse } from "next/server";
import {
  getRequestContext,
  requirePermission,
} from "@/lib/api/requestContext";
import { getJob } from "@/lib/mock/dataStore";

type RouteParams = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const job = getJob(id);

  if (!job) {
    return NextResponse.json(
      { error: "Job not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  return NextResponse.json(job);
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const { id } = await params;
  const job = getJob(id);

  if (!job) {
    return NextResponse.json(
      { error: "Job not found", code: "NOT_FOUND" },
      { status: 404 },
    );
  }

  const { role } = getRequestContext(request);
  const requiredPermission =
    job.type === "split"
      ? "document:split"
      : job.type === "merge"
        ? "document:merge"
        : "document:delete";
  const denied = requirePermission(role, requiredPermission);
  if (denied) return denied;

  if (job.status === "completed" || job.status === "failed") {
    return NextResponse.json(
      { error: "Job already finished", code: "CONFLICT" },
      { status: 409 },
    );
  }

  return NextResponse.json({ ...job, status: "cancelled", progress: job.progress });
}
