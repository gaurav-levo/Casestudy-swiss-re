"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { RoleSwitcher } from "@/components/auth/RoleSwitcher";
import { NetworkStatusBanner } from "@/components/layout/NetworkStatusBanner";
import { ToastContainer } from "@/components/ui/Toast";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <NetworkStatusBanner />
      <ToastContainer />
      <RoleSwitcher />
      {children}
    </QueryClientProvider>
  );
}
