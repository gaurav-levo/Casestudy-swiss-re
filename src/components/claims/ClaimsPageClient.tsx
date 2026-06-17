"use client";

import { AppShell } from "@/components/layout/AppShell";
import { ClaimsGrid } from "@/components/claims/ClaimsGrid";
import { Card } from "@/components/ui/Card";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { StatCard } from "@/components/ui/StatCard";
import { Select } from "@/components/ui/Select";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { useClaimsGridUrlState } from "@/hooks/useClaimsGridUrlState";
import { useClaimsQuery, useClaimsStatsQuery } from "@/hooks/useClaimsQuery";
import type { ClaimStatus } from "@/types";
import { cn } from "@/lib/utils";
import { ClipboardList, FileCheck, Users } from "lucide-react";

const SORT_OPTIONS = [
  { value: "updatedAt:desc", label: "Newest" },
  { value: "updatedAt:asc", label: "Oldest" },
  { value: "claimNumber:asc", label: "Claim ID A–Z" },
  { value: "policyholder:asc", label: "Policyholder A–Z" },
] as const;

export function ClaimsPageClient() {
  const {
    page,
    search,
    status,
    sort,
    returnTo,
    setPage,
    setSearch,
    setStatus,
    setSort,
  } = useClaimsGridUrlState();

  const debouncedSearch = useDebouncedValue(search, 300);

  const [sortBy, sortDir] = sort.split(":") as [
    "updatedAt" | "claimNumber" | "policyholder",
    "asc" | "desc",
  ];

  const { data, isLoading, isFetching, error, refetch } = useClaimsQuery({
    page,
    pageSize: 8,
    sortBy,
    sortDir,
    search: debouncedSearch || undefined,
    status: status || undefined,
  });

  const { data: stats } = useClaimsStatsQuery();

  return (
    <AppShell
      headerSearch={{
        value: search,
        onChange: setSearch,
        placeholder: "Search claims…",
      }}
    >
      <div className="mb-5 grid grid-cols-1 gap-4 sm:mb-7 sm:grid-cols-2 sm:gap-6 xl:grid-cols-3">
        <StatCard
          title="Total Claims"
          value={stats?.totalClaims ?? "—"}
          icon={Users}
          trend={
            stats
              ? {
                  value: stats.trends.total.value,
                  direction: stats.trends.total.direction,
                  label: "this month",
                }
              : undefined
          }
        />
        <StatCard
          title="In Review"
          value={stats?.inReview ?? "—"}
          icon={ClipboardList}
          trend={
            stats
              ? {
                  value: stats.trends.inReview.value,
                  direction: stats.trends.inReview.direction,
                  label: "this month",
                }
              : undefined
          }
        />
        <StatCard
          title="Active Now"
          value={stats?.activeNow ?? "—"}
          icon={FileCheck}
        >
          {stats && (
            <div className="mt-2 flex -space-x-2">
              {["A", "S", "J", "M"].map((initial, i) => (
                <div
                  key={initial}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-full border-2 border-white text-[10px] font-semibold text-white",
                    ["bg-primary", "bg-accent-green", "bg-amber-500", "bg-rose-400"][i],
                  )}
                >
                  {initial}
                </div>
              ))}
            </div>
          )}
        </StatCard>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 px-4 py-4 sm:px-6 sm:py-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-text-primary sm:text-xl">All Claims</h2>
            <p className="text-sm text-accent-green">Active members</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search"
              size="sm"
              className="w-full sm:w-48 lg:hidden"
            />
            <Select
              value={status}
              onChange={(v) => setStatus(v as ClaimStatus | "")}
              className="w-full sm:w-auto"
              options={[
                { value: "" as const, label: "All status" },
                { value: "open", label: "Open" },
                { value: "in_review", label: "In Review" },
                { value: "pending_docs", label: "Pending Docs" },
                { value: "closed", label: "Closed" },
                { value: "denied", label: "Denied" },
              ]}
            />
            <div className="flex w-full items-center gap-2 text-sm text-text-muted sm:w-auto">
              <span className="shrink-0">Sort by:</span>
              <Select
                value={sort}
                onChange={setSort}
                className="w-full flex-1 sm:w-auto"
                options={SORT_OPTIONS}
              />
            </div>
            {isFetching && !isLoading && (
              <span className="text-xs text-text-muted">Updating…</span>
            )}
          </div>
        </div>

        {error ? (
          <div className="mx-4 mb-4 rounded-xl border border-status-inactive-bg bg-status-inactive-bg/30 p-4 text-status-inactive sm:mx-6 sm:mb-6">
            Failed to load claims.{" "}
            <button
              type="button"
              onClick={() => refetch()}
              className="font-medium underline"
            >
              Retry
            </button>
          </div>
        ) : (
          <ClaimsGrid
            data={data?.data ?? []}
            isLoading={isLoading}
            returnTo={returnTo}
          />
        )}

        {data && (
          <Pagination
            page={data.page}
            pageSize={data.pageSize}
            total={data.total}
            totalPages={data.totalPages}
            onPageChange={setPage}
            className="border-t border-border-light"
          />
        )}
      </Card>
    </AppShell>
  );
}
