import type { Permission } from "@/lib/auth/rbac";
import { can } from "@/lib/auth/rbac";
import { useAuthStore } from "@/stores/authStore";

interface PermissionGateProps {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  mode?: "hide" | "disable";
}

export function PermissionGate({
  permission,
  children,
  fallback = null,
  mode = "hide",
}: PermissionGateProps) {
  const role = useAuthStore((s) => s.role);
  const allowed = can(role, permission);

  if (!allowed && mode === "hide") {
    return <>{fallback}</>;
  }

  if (!allowed && mode === "disable") {
    return (
      <div aria-disabled className="pointer-events-none opacity-50">
        {children}
      </div>
    );
  }

  return <>{children}</>;
}
