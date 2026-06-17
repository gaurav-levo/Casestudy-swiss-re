"use client";

import { useEffect } from "react";
import { ErrorFallback } from "@/components/errors/ErrorFallback";

export default function ClaimWorkspaceError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <ErrorFallback
      title="Workspace error"
      message={error.message || "The claim workspace failed to load."}
      onReset={reset}
      backHref="/claims"
      backLabel="Back to claims"
    />
  );
}
