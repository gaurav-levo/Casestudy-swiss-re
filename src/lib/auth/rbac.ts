export type Role = "viewer" | "adjuster" | "supervisor" | "admin";

export type Permission =
  | "claim:read"
  | "claim:edit"
  | "claim:delete"
  | "claim:assign"
  | "document:read"
  | "document:annotate"
  | "document:comment"
  | "document:split"
  | "document:merge"
  | "document:delete";

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  viewer: ["claim:read", "document:read"],
  adjuster: [
    "claim:read",
    "claim:edit",
    "document:read",
    "document:annotate",
    "document:comment",
  ],
  supervisor: [
    "claim:read",
    "claim:edit",
    "claim:assign",
    "claim:delete",
    "document:read",
    "document:annotate",
    "document:comment",
    "document:split",
    "document:merge",
    "document:delete",
  ],
  admin: [
    "claim:read",
    "claim:edit",
    "claim:delete",
    "claim:assign",
    "document:read",
    "document:annotate",
    "document:comment",
    "document:split",
    "document:merge",
    "document:delete",
  ],
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}
