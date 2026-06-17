import { Suspense } from "react";
import { ClaimWorkspaceClient } from "@/components/claims/ClaimWorkspaceClient";

function WorkspaceFallback() {
  return (
    <div className="flex min-h-[400px] items-center justify-center text-sm text-text-muted">
      Loading workspace…
    </div>
  );
}

export default async function ClaimWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return (
    <Suspense fallback={<WorkspaceFallback />}>
      <ClaimWorkspaceClient claimId={id} />
    </Suspense>
  );
}
