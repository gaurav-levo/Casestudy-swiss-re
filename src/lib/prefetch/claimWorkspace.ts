import type { QueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { ClaimSummary, DocumentSummary } from "@/types";

export function prefetchClaimWorkspace(
  queryClient: QueryClient,
  claimId: string,
) {
  void queryClient.prefetchQuery({
    queryKey: ["claim", claimId],
    queryFn: ({ signal }) =>
      apiFetch<ClaimSummary>(`/api/claims/${claimId}`, { signal }),
    staleTime: 30_000,
  });

  void queryClient.prefetchQuery({
    queryKey: ["claim-documents", claimId],
    queryFn: ({ signal }) =>
      apiFetch<{ data: DocumentSummary[] }>(
        `/api/claims/${claimId}/documents`,
        { signal },
      ).then((res) => res.data),
    staleTime: 60_000,
  });
}
