import { Suspense } from "react";
import { ClaimsPageClient } from "@/components/claims/ClaimsPageClient";

function ClaimsPageFallback() {
  return (
    <div className="flex min-h-[400px] items-center justify-center text-sm text-text-muted">
      Loading claims…
    </div>
  );
}

export default function ClaimsPage() {
  return (
    <Suspense fallback={<ClaimsPageFallback />}>
      <ClaimsPageClient />
    </Suspense>
  );
}
