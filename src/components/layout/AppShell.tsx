"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";
import { SearchInput } from "@/components/ui/SearchInput";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { useAuthStore } from "@/stores/authStore";
import { cn } from "@/lib/utils";

interface AppShellProps {
  children: React.ReactNode;
  showHeader?: boolean;
  subtitle?: string;
  headerSearch?: {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
  };
}

export function AppShell({
  children,
  showHeader = true,
  subtitle,
  headerSearch,
}: AppShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const displayName = useAuthStore((s) => s.displayName);
  const firstName = displayName.split(" ")[0];

  useEffect(() => {
    if (isDesktop) {
      setMobileNavOpen(false);
    }
  }, [isDesktop]);

  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileNavOpen]);

  const handleSidebarToggle = () => {
    if (isDesktop) {
      setSidebarCollapsed((c) => !c);
    } else {
      setMobileNavOpen(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-surface-muted">
      {/* Mobile backdrop */}
      {mobileNavOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation menu"
        />
      )}

      {/* Sidebar — drawer on mobile, inline on desktop */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 shrink-0 transition-transform duration-300 ease-in-out lg:static lg:z-auto lg:translate-x-0",
          mobileNavOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Sidebar
          collapsed={isDesktop && sidebarCollapsed}
          onToggle={handleSidebarToggle}
          onNavigate={() => setMobileNavOpen(false)}
          isMobileDrawer={!isDesktop}
        />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="flex items-center gap-3 border-b border-border-light bg-surface px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-muted"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
          </button>
          <span className="text-sm font-semibold text-text-secondary">
            Dashboard <span className="font-normal text-text-muted">v.01</span>
          </span>
        </div>

        {showHeader && (
          <header className="px-4 pb-2 pt-4 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h1 className="text-xl font-medium text-text-primary sm:text-2xl">
                  Hello {firstName} 👋
                </h1>
                {subtitle && (
                  <p className="mt-1 text-sm text-text-muted">{subtitle}</p>
                )}
              </div>
              {headerSearch && (
                <SearchInput
                  value={headerSearch.value}
                  onChange={headerSearch.onChange}
                  placeholder={headerSearch.placeholder ?? "Search"}
                  className="hidden w-full lg:block lg:w-72"
                />
              )}
            </div>
          </header>
        )}

        <main className="flex-1 px-4 pb-6 sm:px-6 sm:pb-8 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
