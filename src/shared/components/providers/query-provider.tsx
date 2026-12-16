"use client";

import { QueryClient } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import * as React from "react";

import { createIdbPersister, shouldPersistQuery } from "@ksm/shared/lib/query-persistence";

// How long a persisted cache stays usable offline before it is discarded as too stale.
const MAX_AGE = 24 * 60 * 60 * 1000;
// Bump to invalidate every persisted cache after a shape change in what we store.
const PERSIST_BUSTER = "ksm-rq-v1";

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            // Must be >= MAX_AGE: a query GC'd from memory can't be persisted, so keep read
            // data around long enough to survive to disk and back for offline use.
            gcTime: MAX_AGE,
            refetchOnWindowFocus: false,
            retry: 1,
          },
          mutations: {
            retry: 0,
          },
        },
      }),
  );
  const [persister] = React.useState(() => createIdbPersister());

  return (
    <PersistQueryClientProvider
      client={client}
      persistOptions={{
        persister,
        maxAge: MAX_AGE,
        buster: PERSIST_BUSTER,
        dehydrateOptions: { shouldDehydrateQuery: shouldPersistQuery },
      }}
    >
      {children}
      {process.env.NODE_ENV === "development" && <ReactQueryDevtools initialIsOpen={false} />}
    </PersistQueryClientProvider>
  );
}
