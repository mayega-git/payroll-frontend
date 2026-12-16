import { get, set } from "idb-keyval";

import { encryptJson, decryptJson, type EncryptedPayload } from "@ksm/shared/lib/local-crypto";

/**
 * Durable outbox for offline-first writes.
 *
 * When a mutation cannot reach the server (offline, or the network dropped mid-request) it is
 * appended here and replayed, in order, once the connection returns. Each item carries a stable
 * {@link OutboxItem.idempotencyKey} so a replay is deduplicated server-side (see the kernel-core
 * idempotency filter): the write happens exactly once even if it is sent more than once.
 *
 * Items are tagged with the user who queued them and only replayed for that same user, so a write
 * queued offline is never flushed under a different account on a shared device.
 */

export type OutboxStatus = "pending" | "rejected";

export type OutboxItem = {
  /** Local id of the queue entry (not the entity id). */
  id: string;
  /** Stable key that makes the server-side replay idempotent. */
  idempotencyKey: string;
  /** User who queued the write; only this user replays it. */
  userId: string;
  method: "POST" | "PUT" | "PATCH" | "DELETE";
  url: string;
  body: unknown;
  /** Short human label for the sync UI, e.g. "Convocation — Jean Dupont". */
  label?: string;
  createdAt: number;
  attempts: number;
  status: OutboxStatus;
  /** Set when the server rejected the write (4xx): it will not be retried automatically. */
  error?: string;
};

const STORE_KEY = "ksm-outbox";

type Listener = (items: OutboxItem[]) => void;
const listeners = new Set<Listener>();

// Queued writes can carry sensitive bodies (salaries, garnishment amounts, medical conclusions),
// so the outbox is encrypted at rest with the same shared key as the query cache.
async function read(): Promise<OutboxItem[]> {
  try {
    const payload = await get<EncryptedPayload>(STORE_KEY);
    return (await decryptJson<OutboxItem[]>(payload)) ?? [];
  } catch {
    return [];
  }
}

async function write(items: OutboxItem[]): Promise<void> {
  const payload = await encryptJson(items);
  if (payload) await set(STORE_KEY, payload);
  for (const listener of listeners) listener(items);
}

/** Subscribe to outbox changes (for a sync-status indicator). Returns an unsubscribe function. */
export function subscribeOutbox(listener: Listener): () => void {
  listeners.add(listener);
  void read().then(listener);
  return () => listeners.delete(listener);
}

export async function listOutbox(): Promise<OutboxItem[]> {
  return read();
}

export async function enqueue(
  item: Omit<OutboxItem, "id" | "createdAt" | "attempts" | "status">,
): Promise<OutboxItem> {
  const entry: OutboxItem = {
    ...item,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    attempts: 0,
    status: "pending",
  };
  const items = await read();
  items.push(entry);
  await write(items);
  return entry;
}

export async function removeOutboxItem(id: string): Promise<void> {
  await write((await read()).filter((item) => item.id !== id));
}

/** A network error means "still offline / unreachable" — keep the item and retry later. */
function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError || (typeof navigator !== "undefined" && !navigator.onLine);
}

let flushing = false;

/**
 * Replay every pending write for {@code userId}, in queue order. Stops at the first network error
 * (still offline) leaving the rest queued. A server rejection (4xx) marks that one item as rejected
 * and moves on, so one bad write never blocks the others.
 *
 * @returns the number of items successfully flushed.
 */
export async function flushOutbox(userId: string): Promise<number> {
  if (flushing || (typeof navigator !== "undefined" && !navigator.onLine)) return 0;
  flushing = true;
  let flushed = 0;
  try {
    // Re-read between items so concurrent enqueues are seen.
    for (;;) {
      const items = await read();
      const next = items.find((item) => item.status === "pending" && item.userId === userId);
      if (!next) break;

      try {
        const response = await fetch(next.url, {
          method: next.method,
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "Idempotency-Key": next.idempotencyKey,
          },
          body: next.body === undefined ? undefined : JSON.stringify(next.body),
        });
        if (response.ok) {
          await removeOutboxItem(next.id);
          flushed += 1;
        } else if (response.status >= 400 && response.status < 500 && response.status !== 409) {
          // Validation / permission failure — not retryable. Keep it for the user to see and resolve.
          await markRejected(next.id, `HTTP ${response.status}`);
        } else {
          // 5xx or 409 (still processing): count the attempt and stop so we back off.
          await bumpAttempt(next.id);
          break;
        }
      } catch (error) {
        if (isNetworkError(error)) break; // offline again — leave everything queued
        await markRejected(next.id, error instanceof Error ? error.message : "unknown");
      }
    }
  } finally {
    flushing = false;
  }
  return flushed;
}

async function markRejected(id: string, error: string): Promise<void> {
  await write(
    (await read()).map((item) =>
      item.id === id ? { ...item, status: "rejected", error, attempts: item.attempts + 1 } : item,
    ),
  );
}

async function bumpAttempt(id: string): Promise<void> {
  await write(
    (await read()).map((item) => (item.id === id ? { ...item, attempts: item.attempts + 1 } : item)),
  );
}

/** Retry a rejected item (user asked to try again). */
export async function retryOutboxItem(id: string): Promise<void> {
  await write(
    (await read()).map((item) =>
      item.id === id ? { ...item, status: "pending", error: undefined } : item,
    ),
  );
}
