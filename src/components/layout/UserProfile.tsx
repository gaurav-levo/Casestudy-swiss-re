"use client";

import { useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { useClickOutside } from "@/hooks/useClickOutside";
import { ROLE_LABELS } from "@/lib/auth/roleOptions";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";

interface UserProfileProps {
  collapsed?: boolean;
}

export function UserProfile({ collapsed = false }: UserProfileProps) {
  const displayName = useAuthStore((s) => s.displayName);
  const jobTitle = useAuthStore((s) => s.jobTitle) ?? "Project Manager";
  const role = useAuthStore((s) => s.role);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useClickOutside(containerRef, () => setOpen(false));

  const firstName = displayName.split(" ")[0];
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const profileMenu = open && (
    <div
      className={cn(
        "absolute z-50 overflow-hidden rounded-xl border border-border bg-white shadow-card",
        collapsed
          ? "bottom-full left-1/2 mb-2 w-48 -translate-x-1/2"
          : "bottom-full left-0 right-0 mb-2",
      )}
    >
      <div className="border-b border-border-light px-4 py-3">
        <p className="text-sm font-semibold text-text-primary">{displayName}</p>
        <p className="text-xs text-text-muted">{jobTitle}</p>
        <p className="mt-2 text-xs text-text-muted">
          Role: <span className="font-medium text-text-secondary">{ROLE_LABELS[role]}</span>
        </p>
      </div>
    </div>
  );

  if (collapsed) {
    return (
      <div ref={containerRef} className="relative flex justify-center px-2 pb-2">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={`${displayName}, ${jobTitle}`}
          aria-expanded={open}
        >
          <Avatar initials={initials} size="sm" />
        </button>
        {profileMenu}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative mt-auto border-t border-border-light pt-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-surface-muted"
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Avatar initials={initials} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-text-primary">{firstName}</p>
          <p className="truncate text-xs text-text-muted">{jobTitle}</p>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-text-placeholder transition",
            open && "rotate-180",
          )}
          strokeWidth={2}
        />
      </button>
      {profileMenu}
    </div>
  );
}
