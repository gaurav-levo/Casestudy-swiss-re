import { useQuery } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api/client";
import type { AsyncJob } from "@/types";

export function useJobQuery(jobId?: string) {
  return useQuery({
    queryKey: ["job", jobId],
    queryFn: ({ signal }) => apiFetch<AsyncJob>(`/api/jobs/${jobId}`, { signal }),
    enabled: Boolean(jobId),
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status) return 1000;
      if (status === "completed" || status === "failed" || status === "cancelled") {
        return false;
      }
      return 1000;
    },
  });
}
