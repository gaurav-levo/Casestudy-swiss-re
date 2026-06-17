"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronRight,
  CircleHelp,
  FileText,
  LayoutDashboard,
  Megaphone,
  PanelLeftClose,
  PanelLeftOpen,
  Shield,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { UserProfile } from "@/components/layout/UserProfile";
import { cn } from "@/lib/utils";

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  onNavigate?: () => void;
  isMobileDrawer?: boolean;
}

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
  disabled?: boolean;
  highlight?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/claims", icon: LayoutDashboard, highlight: false },
  { label: "Product", href: "/claims", icon: Users, highlight: true },
  { label: "Customers", href: "#", icon: FileText, disabled: true },
  { label: "Income", href: "#", icon: Wallet, disabled: true },
  { label: "Promote", href: "#", icon: Megaphone, disabled: true },
  { label: "Help", href: "#", icon: CircleHelp, disabled: true },
];

function LogoIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden
    >
      <path
        d="M16 2L28 9V23L16 30L4 23V9L16 2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <circle cx="16" cy="16" r="5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function Sidebar({
  collapsed,
  onToggle,
  onNavigate,
  isMobileDrawer = false,
}: SidebarProps) {
  const pathname = usePathname();
  const showCollapsed = collapsed && !isMobileDrawer;

  const isActive = (item: NavItem) => {
    if (item.href === "#") return false;
    if (item.highlight) {
      return pathname === item.href || pathname.startsWith(`${item.href}/`);
    }
    return false;
  };

  if (showCollapsed) {
    return (
      <aside className="flex h-full w-[90px] flex-col bg-text-secondary py-6">
        <LogoIcon className="mx-auto mb-8 h-8 w-8 text-white" />
        <nav className="flex flex-1 flex-col items-center gap-2">
          {NAV_ITEMS.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = isActive(item);
            return (
              <Link
                key={item.label}
                href={item.disabled ? "#" : item.href}
                onClick={onNavigate}
                className={cn(
                  "flex h-11 w-11 items-center justify-center rounded-lg transition",
                  active ? "bg-primary text-white" : "text-text-placeholder hover:text-white",
                  item.disabled && "pointer-events-none opacity-40",
                )}
                title={item.label}
              >
                <Icon className="h-5 w-5" strokeWidth={1.5} />
              </Link>
            );
          })}
        </nav>
        <UserProfile collapsed />
        <button
          type="button"
          onClick={onToggle}
          className="mx-auto mt-3 flex h-11 w-11 items-center justify-center rounded-lg text-text-placeholder hover:text-white"
          aria-label="Expand sidebar"
        >
          <PanelLeftOpen className="h-5 w-5" strokeWidth={1.5} />
        </button>
      </aside>
    );
  }

  return (
    <aside
      className={cn(
        "flex h-full flex-col bg-surface shadow-soft",
        isMobileDrawer ? "w-[min(306px,85vw)] px-5 py-6" : "w-[306px] px-6 py-8",
      )}
    >
      <div className="mb-8 flex items-center justify-between gap-3 sm:mb-10">
        <div className="flex items-center gap-3">
          <LogoIcon className="h-8 w-8 text-text-secondary" />
          <span className="text-lg font-semibold text-text-secondary">
            Dashboard <span className="text-sm font-normal text-text-muted">v.01</span>
          </span>
        </div>
        {isMobileDrawer && (
          <button
            type="button"
            onClick={onToggle}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-text-muted hover:bg-surface-muted lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        )}
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item);

          return (
            <Link
              key={item.label}
              href={item.disabled ? "#" : item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition",
                active
                  ? "bg-primary text-white"
                  : "text-text-muted hover:bg-surface-muted hover:text-text-secondary",
                item.disabled && "pointer-events-none opacity-50",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" strokeWidth={1.5} />
              <span className="flex-1">{item.label}</span>
              {!item.disabled && item.label !== "Help" && (
                <ChevronRight
                  className={cn("h-4 w-4", active ? "text-white/70" : "text-text-placeholder")}
                  strokeWidth={1.5}
                />
              )}
            </Link>
          );
        })}
      </nav>

      {!isMobileDrawer && (
        <button
          type="button"
          onClick={onToggle}
          className="mb-4 hidden items-center gap-2 rounded-lg px-2 py-2 text-sm text-text-muted transition hover:bg-surface-muted hover:text-text-secondary lg:flex"
        >
          <PanelLeftClose className="h-4 w-4" strokeWidth={1.5} />
          Collapse menu
        </button>
      )}

      <UserProfile />
    </aside>
  );
}
