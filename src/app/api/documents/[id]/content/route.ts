import { NextRequest, NextResponse } from "next/server";
import { getRequestContext, requirePermission } from "@/lib/api/requestContext";
import { getDocumentById, getSamplePdfBytes } from "@/lib/mock/dataStore";

type RouteParams = { params: Promise<{ id: string }> };

function parseRange(rangeHeader: string | null, totalBytes: number) {
  if (!rangeHeader) return null;
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return null;

  const startStr = match[1];
  const endStr = match[2];

  const start =
    startStr === "" ? Math.max(totalBytes - Number.parseInt(endStr, 10), 0) : Number.parseInt(startStr, 10);
  const end =
    endStr === "" ? totalBytes - 1 : Number.parseInt(endStr, 10);

  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  if (start < 0 || end < 0 || start > end || start >= totalBytes) return null;

  return { start, end };
}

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

  const pdf = await getSamplePdfBytes();
  const totalBytes = pdf.sizeBytes;
  const range = parseRange(request.headers.get("range"), totalBytes);

  if (!range) {
    const headers = new Headers();
    headers.set("Content-Type", "application/pdf");
    headers.set("Content-Length", String(totalBytes));
    headers.set("Accept-Ranges", "bytes");
    return new NextResponse(Buffer.from(pdf.bytes), { status: 200, headers });
  }

  const { start, end } = range;
  const chunk = pdf.bytes.subarray(start, end + 1);

  const headers = new Headers();
  headers.set("Content-Type", "application/pdf");
  headers.set("Accept-Ranges", "bytes");
  headers.set("Content-Length", String(chunk.byteLength));
  headers.set("Content-Range", `bytes ${start}-${end}/${totalBytes}`);

  return new NextResponse(Buffer.from(chunk), { status: 206, headers });
}

