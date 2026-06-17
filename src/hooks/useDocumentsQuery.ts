import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { DocumentSummary } from "@/types";

export function useClaimDocumentsQuery(claimId: string) {
  return useQuery({
    queryKey: ["claim-documents", claimId],
    queryFn: ({ signal }) =>
      apiFetch<{ data: DocumentSummary[] }>(
        `/api/claims/${claimId}/documents`,
        { signal },
      ).then((res) => res.data),
    enabled: Boolean(claimId),
    staleTime: 60_000,
  });
}
