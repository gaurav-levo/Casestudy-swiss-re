import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { Annotation } from "@/types";

export function useDocumentAnnotationsQuery(documentId?: string) {
  return useQuery({
    queryKey: ["document-annotations", documentId],
    queryFn: ({ signal }) =>
      apiFetch<{ data: Annotation[] }>(
        `/api/documents/${documentId}/annotations`,
        { signal },
      ).then((res) => res.data),
    enabled: Boolean(documentId),
    staleTime: 30_000,
  });
}
