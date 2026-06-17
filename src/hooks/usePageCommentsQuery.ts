import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { PageComment } from "@/types";

export function usePageCommentsQuery({
  documentId,
  pageNumber,
}: {
  documentId?: string;
  pageNumber?: number;
}) {
  return useQuery({
    queryKey: ["page-comments", documentId, pageNumber],
    queryFn: ({ signal }) =>
      apiFetch<{ data: PageComment[] }>(
        `/api/documents/${documentId}/pages/${pageNumber}/comments`,
        { signal },
      ).then((res) => res.data),
    enabled: Boolean(documentId) && Boolean(pageNumber),
    staleTime: 30_000,
  });
}
