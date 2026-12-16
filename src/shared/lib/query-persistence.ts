import { del, get, set } from "idb-keyval";
import type { PersistedClient, Persister } from "@tanstack/react-query-persist-client";
import type { Query } from "@tanstack/react-query";

import { encryptJson, decryptJson, type EncryptedPayload } from "@ksm/shared/lib/local-crypto";

/**
 * Encrypted persistence of the React Query cache to IndexedDB — the read half of offline-first.
 *
 * Once a screen has loaded online, its data is written here so the same screen renders from the
 * local copy when the network is gone. This is separate from the service worker (which caches the
 * app shell, never /api data): here is where the confidential data (salary, medical) lives offline.
 *
 * Security posture:
 *  - <b>encrypted at rest</b> (see local-crypto): the cache on disk is ciphertext, not readable
 *    salary/medical data;
 *  - the ciphertext is purged on every logout / org switch (clearPersistedQueryCache), which is
 *    what actually protects the data — a residual key alone can decrypt nothing;
 *  - capped by maxAge (see the provider) so stale data can't linger indefinitely.
 */

const IDB_KEY = "ksm-react-query-cache";

/**
 * IndexedDB-backed persister that encrypts the cache at rest. If encryption is unavailable (no
 * secure context / SubtleCrypto), it stores <b>nothing</b> rather than falling back to plaintext —
 * losing offline reads is acceptable, leaking salary data to disk is not.
 */
export function createIdbPersister(): Persister {
  return {
    persistClient: async (client: PersistedClient) => {
      const payload = await encryptJson(client);
      if (payload) await set(IDB_KEY, payload);
    },
    restoreClient: async () => {
      const payload = await get<EncryptedPayload>(IDB_KEY);
      return (await decryptJson<PersistedClient>(payload)) ?? undefined;
    },
    removeClient: () => del(IDB_KEY),
  };
}

/**
 * Which queries get written to disk. Only successful queries that carry data are persisted;
 * errors, loading and empty states never are (they would just replay a broken screen offline).
 * The denylist below is the place to exclude volatile keys (e.g. type-ahead search) if needed.
 */
export function shouldPersistQuery(query: Query): boolean {
  if (query.state.status !== "success" || query.state.data === undefined) {
    return false;
  }
  // Reserved for keys we never want on disk. Empty today — the app's reads are all worth caching.
  const DENYLIST: string[] = [];
  const namespace = Array.isArray(query.queryKey) ? String(query.queryKey[0]) : "";
  return !DENYLIST.includes(namespace);
}

/** Wipe the persisted query-cache ciphertext. Call on logout / org switch. Never throws. */
export async function clearPersistedQueryCache(): Promise<void> {
  try {
    await del(IDB_KEY);
  } catch {
    // best-effort — a failed purge must not block logout
  }
}
