import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { ClaimSummary, ClaimsQueryParams, ClaimsStats, PaginatedResponse } from "@/types";

function buildClaimsQuery(params: ClaimsQueryParams): string {
  const search = new URLSearchParams();
  if (params.page) search.set("page", String(params.page));
  if (params.pageSize) search.set("pageSize", String(params.pageSize));
  if (params.sortBy) search.set("sortBy", params.sortBy);
  if (params.sortDir) search.set("sortDir", params.sortDir);
  if (params.status) search.set("status", params.status);
  if (params.channel) search.set("channel", params.channel);
  if (params.search) search.set("search", params.search);
  if (params.assigneeId) search.set("assigneeId", params.assigneeId);
  return search.toString();
}

export function useClaimsQuery(params: ClaimsQueryParams) {
  const queryString = buildClaimsQuery(params);

  return useQuery({
    queryKey: ["claims", params],
    queryFn: ({ signal }) =>
      apiFetch<PaginatedResponse<ClaimSummary>>(`/api/claims?${queryString}`, {
        signal,
      }),
    placeholderData: (prev) => prev,
  });
}

export function useClaimQuery(id: string) {
  return useQuery({
    queryKey: ["claim", id],
    queryFn: ({ signal }) =>
      apiFetch<ClaimSummary>(`/api/claims/${id}`, { signal }),
    enabled: Boolean(id),
  });
}

export function useClaimsStatsQuery() {
  return useQuery({
    queryKey: ["claims-stats"],
    queryFn: ({ signal }) => apiFetch<ClaimsStats>("/api/claims/stats", { signal }),
    staleTime: 60_000,
  });
}
