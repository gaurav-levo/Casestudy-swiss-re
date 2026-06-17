import type { Role } from "@/lib/auth/rbac";
import { can } from "@/lib/auth/rbac";
import type { Permission } from "@/lib/auth/rbac";
import type { NextRequest } from "next/server";

export function getRequestContext(request: NextRequest): {
  role: Role;
  userId: string;
} {
  const role = (request.headers.get("x-user-role") ?? "viewer") as Role;
  const userId = request.headers.get("x-user-id") ?? "anonymous";
  return { role, userId };
}

export function requirePermission(
  role: Role,
  permission: Permission,
): Response | null {
  if (!can(role, permission)) {
    return Response.json(
      {
        error: "Forbidden",
        code: "FORBIDDEN",
        details: { permission },
      },
      { status: 403 },
    );
  }
  return null;
}

export function parseIntParam(value: string | null, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}
