'use client';

import { useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { LyzrClientToolsProvider } from 'lyzr-client-tools';

import { WorkspaceTools } from '@/features/frontend-tools/components/workspace-tools';
import { CustomerInformationTools } from '@/features/frontend-tools/components/customer-information-tools';
import { AppStateRegistrar } from '@/features/frontend-tools/components/app-state-registrar';

export function Providers({ children }: { children: React.ReactNode }) {
  // Create the client once per browser session, kept stable across re-renders.
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  return (
    <LyzrClientToolsProvider>
      <QueryClientProvider client={queryClient}>
        <WorkspaceTools />
        <CustomerInformationTools />
        <AppStateRegistrar />
        {children}
        {process.env.NODE_ENV === 'development' && (
          <ReactQueryDevtools initialIsOpen={false} />
        )}
      </QueryClientProvider>
    </LyzrClientToolsProvider>
  );
}
