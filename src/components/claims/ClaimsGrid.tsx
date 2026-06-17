"use client";

import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
} from "@tanstack/react-table";
import Link from "next/link";
import { MoreHorizontal } from "lucide-react";
import { useCallback, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { PermissionGate } from "@/components/auth/PermissionGate";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ClaimSummary } from "@/types";
import { formatBytes, formatChannel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { prefetchClaimWorkspace } from "@/lib/prefetch/claimWorkspace";

interface ClaimsGridProps {
  data: ClaimSummary[];
  isLoading?: boolean;
  returnTo?: string;
  onAssign?: (claim: ClaimSummary) => void;
  onDelete?: (claim: ClaimSummary) => void;
}

function buildWorkspaceHref(claimId: string, returnTo?: string) {
  if (!returnTo || returnTo === "/claims") {
    return `/claims/${claimId}`;
  }
  return `/claims/${claimId}?returnTo=${encodeURIComponent(returnTo)}`;
}

function ClaimMobileCard({
  claim,
  returnTo,
  onPrefetch,
  onAssign,
  onDelete,
}: {
  claim: ClaimSummary;
  returnTo?: string;
  onPrefetch: (claimId: string) => void;
  onAssign?: (claim: ClaimSummary) => void;
  onDelete?: (claim: ClaimSummary) => void;
}) {
  const href = buildWorkspaceHref(claim.id, returnTo);

  return (
    <div
      className="rounded-xl border border-border-light bg-surface p-4"
      onMouseEnter={() => onPrefetch(claim.id)}
      onFocus={() => onPrefetch(claim.id)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={href}
            className="font-medium text-text-secondary hover:text-primary"
          >
            {claim.claimNumber}
          </Link>
          <p className="mt-1 truncate text-sm text-text-muted">{claim.policyholder}</p>
        </div>
        <StatusBadge status={claim.status} />
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-text-muted">Channel</dt>
          <dd className="mt-0.5 text-text-secondary">{formatChannel(claim.channel)}</dd>
        </div>
        <div>
          <dt className="text-text-muted">Doc size</dt>
          <dd className="mt-0.5 text-text-secondary">{formatBytes(claim.totalDocumentBytes)}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-text-muted">Assignee</dt>
          <dd className="mt-0.5 text-text-secondary">{claim.assigneeName ?? "—"}</dd>
        </div>
      </dl>
      <div className="mt-3 flex flex-wrap gap-2 border-t border-border-light pt-3">
        <PermissionGate permission="claim:edit">
          <button type="button" className="text-xs text-primary hover:underline">
            Edit
          </button>
        </PermissionGate>
        <PermissionGate permission="claim:assign">
          <button
            type="button"
            className="text-xs text-primary hover:underline"
            onClick={() => onAssign?.(claim)}
          >
            Assign
          </button>
        </PermissionGate>
        <PermissionGate permission="claim:delete">
          <button
            type="button"
            className="text-xs text-status-inactive hover:underline"
            onClick={() => onDelete?.(claim)}
          >
            Delete
          </button>
        </PermissionGate>
      </div>
    </div>
  );
}

export function ClaimsGrid({
  data,
  isLoading,
  returnTo,
  onAssign,
  onDelete,
}: ClaimsGridProps) {
  const queryClient = useQueryClient();

  const handlePrefetch = useCallback(
    (claimId: string) => {
      prefetchClaimWorkspace(queryClient, claimId);
    },
    [queryClient],
  );

  const columns = useMemo<ColumnDef<ClaimSummary>[]>(
    () => [
      {
        accessorKey: "claimNumber",
        header: "Claim ID",
        meta: { className: "min-w-[120px]" },
        cell: ({ row }) => (
          <Link
            href={buildWorkspaceHref(row.original.id, returnTo)}
            className="font-medium text-text-secondary hover:text-primary"
          >
            {row.original.claimNumber}
          </Link>
        ),
      },
      {
        accessorKey: "policyholder",
        header: "Policyholder",
        meta: { className: "min-w-[140px]" },
        cell: ({ getValue }) => (
          <span className="text-text-muted">{getValue<string>()}</span>
        ),
      },
      {
        accessorKey: "channel",
        header: "Channel",
        meta: { className: "hidden lg:table-cell" },
        cell: ({ getValue }) => (
          <span className="text-text-muted">{formatChannel(getValue<string>())}</span>
        ),
      },
      {
        accessorKey: "assigneeName",
        header: "Assignee",
        meta: { className: "hidden md:table-cell" },
        cell: ({ getValue }) => (
          <span className="text-text-muted">{getValue<string>() ?? "—"}</span>
        ),
      },
      {
        accessorKey: "totalDocumentBytes",
        header: "Doc Size",
        meta: { className: "hidden sm:table-cell" },
        cell: ({ getValue }) => (
          <span className="text-text-muted">{formatBytes(getValue<number>())}</span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        meta: { className: "min-w-[100px]" },
        cell: ({ getValue }) => <StatusBadge status={getValue<ClaimSummary["status"]>()} />,
      },
      {
        id: "actions",
        header: "",
        meta: { className: "w-[1%]" },
        cell: ({ row }) => (
          <div className="flex items-center justify-end gap-1">
            <PermissionGate permission="claim:edit">
              <button
                type="button"
                className="hidden rounded px-2 py-1 text-xs text-primary hover:bg-primary-light sm:inline"
              >
                Edit
              </button>
            </PermissionGate>
            <PermissionGate permission="claim:assign">
              <button
                type="button"
                className="hidden rounded px-2 py-1 text-xs text-primary hover:bg-primary-light sm:inline"
                onClick={() => onAssign?.(row.original)}
              >
                Assign
              </button>
            </PermissionGate>
            <PermissionGate permission="claim:delete">
              <button
                type="button"
                className="hidden rounded px-2 py-1 text-xs text-status-inactive hover:bg-status-inactive-bg sm:inline"
                onClick={() => onDelete?.(row.original)}
              >
                Delete
              </button>
            </PermissionGate>
            <button
              type="button"
              className="rounded p-1 text-text-muted hover:bg-surface-muted sm:hidden"
              aria-label="More actions"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
          </div>
        ),
      },
    ],
    [onAssign, onDelete, returnTo],
  );

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (isLoading) {
    return (
      <>
        <div className="space-y-3 p-4 md:hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-surface-muted" />
          ))}
        </div>
        <div className="hidden space-y-3 p-6 md:block">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-12 animate-pulse rounded bg-surface-muted" />
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <div className="space-y-3 p-4 md:hidden">
        {data.map((claim) => (
          <ClaimMobileCard
            key={claim.id}
            claim={claim}
            returnTo={returnTo}
            onPrefetch={handlePrefetch}
            onAssign={onAssign}
            onDelete={onDelete}
          />
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] text-sm lg:min-w-[900px]">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="border-b border-border-light">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className={cn(
                      "px-4 py-4 text-left text-sm font-medium tracking-wide text-text-muted lg:px-6",
                      (header.column.columnDef.meta as { className?: string })?.className,
                    )}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="border-b border-border-light transition hover:bg-surface-muted/50"
                onMouseEnter={() => handlePrefetch(row.original.id)}
                onFocus={() => handlePrefetch(row.original.id)}
              >
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    className={cn(
                      "px-4 py-4 text-text-secondary lg:px-6 lg:py-5",
                      (cell.column.columnDef.meta as { className?: string })?.className,
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
