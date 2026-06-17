"use client";

import { useCallback, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { ClaimStatus } from "@/types";

const DEFAULT_SORT = "updatedAt:desc";

export function useClaimsGridUrlState() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);
  const search = searchParams.get("search") ?? "";
  const status = (searchParams.get("status") ?? "") as ClaimStatus | "";
  const sort = searchParams.get("sort") ?? DEFAULT_SORT;

  const queryString = useMemo(() => searchParams.toString(), [searchParams]);

  const updateParams = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (value === null || value === "") {
          next.delete(key);
        } else {
          next.set(key, value);
        }
      }
      const qs = next.toString();
      router.replace(qs ? `/claims?${qs}` : "/claims", { scroll: false });
    },
    [router, searchParams],
  );

  const setPage = useCallback(
    (nextPage: number) => updateParams({ page: String(nextPage) }),
    [updateParams],
  );

  const setSearch = useCallback(
    (value: string) => updateParams({ search: value || null, page: "1" }),
    [updateParams],
  );

  const setStatus = useCallback(
    (value: ClaimStatus | "") => updateParams({ status: value || null, page: "1" }),
    [updateParams],
  );

  const setSort = useCallback(
    (value: string) => updateParams({ sort: value, page: "1" }),
    [updateParams],
  );

  const returnTo = queryString ? `/claims?${queryString}` : "/claims";

  return {
    page,
    search,
    status,
    sort,
    queryString,
    returnTo,
    setPage,
    setSearch,
    setStatus,
    setSort,
  };
}
