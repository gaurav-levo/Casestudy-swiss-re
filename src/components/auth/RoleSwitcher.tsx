"use client";

import type { Role } from "@/lib/auth/rbac";
import { ROLE_SELECT_OPTIONS } from "@/lib/auth/roleOptions";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { Select } from "@/components/ui/Select";

export function RoleSwitcher() {
  const role = useAuthStore((s) => s.role);
  const setRole = useAuthStore((s) => s.setRole);

  if (process.env.NODE_ENV === "production") {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed bottom-4 right-4 z-50 rounded-2xl border border-border bg-white/90 p-3 shadow-card backdrop-blur",
        "max-sm:bottom-3 max-sm:right-3",
      )}
    >
      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-text-muted">
        Role (dev)
      </p>
      <Select
        value={role}
        onChange={(value: Role) => setRole(value)}
        options={ROLE_SELECT_OPTIONS}
        className="min-w-[160px]"
        aria-label="Switch role for demo"
      />
    </div>
  );
}
