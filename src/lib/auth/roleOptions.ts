import type { Role } from "@/lib/auth/rbac";

export const ROLES: Role[] = ["viewer", "adjuster", "supervisor", "admin"];

export const ROLE_LABELS: Record<Role, string> = {
  viewer: "Viewer",
  adjuster: "Claims Adjuster",
  supervisor: "Supervisor",
  admin: "Administrator",
};

export const ROLE_SELECT_OPTIONS = ROLES.map((role) => ({
  value: role,
  label: ROLE_LABELS[role],
}));
