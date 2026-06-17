"use client";

import { useEffect } from "react";
import { ErrorFallback } from "@/components/errors/ErrorFallback";

export default function GlobalError({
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
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-surface p-6 font-sans">
        <ErrorFallback
          title="Application error"
          message={error.message || "An unexpected error occurred."}
          onReset={reset}
          backHref="/claims"
          backLabel="Back to claims"
        />
      </body>
    </html>
  );
}
