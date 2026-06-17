"use client";

import { useEffect } from "react";
import { ErrorFallback } from "@/components/errors/ErrorFallback";

export default function ClaimsError({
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
      title="Could not load claims"
      message={error.message || "The claims dashboard failed to render."}
      onReset={reset}
      backHref="/claims"
      backLabel="Reload claims"
    />
  );
}
