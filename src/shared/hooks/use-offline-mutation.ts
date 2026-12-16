"use client";

import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { toast } from "sonner";

import { apiMutate, BffApiError, type MutateResult } from "@ksm/shared/lib/api-client";

type OfflineMutationConfig<TVars, TData, TCache> = {
  /** URL, or a function of the variables when the id is in the path. */
  url: string | ((vars: TVars) => string);
  /** HTTP method, or a function of the variables (e.g. apply=POST vs cancel=DELETE). */
  method:
    | "POST"
    | "PUT"
    | "PATCH"
    | "DELETE"
    | ((vars: TVars) => "POST" | "PUT" | "PATCH" | "DELETE");
  /** Request body, or a function of the variables. Omit for bodyless actions (approve/cancel…). */
  body?: (vars: TVars) => unknown;
  /** Outbox / sync-UI label, e.g. "Prêt — 200 000 FCFA". */
  label?: (vars: TVars) => string;
  userId: string;

  /** Toast when the write was queued offline. */
  queuedMessage: string;
  /** Toast when the write went straight through online. Omit for silent success. */
  doneMessage?: string | ((vars: TVars) => string);
  /** Fallback toast for a non-HTTP error. */
  errorMessage: string;

  /**
   * Optimistic cache edit applied on mutate and rolled back on a real error. `update` receives the
   * current cached value and returns the new one (insert into a list, flip a status, …).
   */
  optimistic?: {
    key: QueryKey;
    update: (current: TCache | undefined, vars: TVars) => TCache;
  };
  /** Queries to invalidate once the write actually lands online (defaults to the optimistic key). */
  invalidateKey?: QueryKey;
  /** Runs after a real online success — e.g. navigate to the created entity. */
  onDone?: (data: TData, vars: TVars) => void;
  /** Runs when the write was queued offline — e.g. close a dialog, reset a form. */
  onQueued?: (vars: TVars) => void;
  /** Side effect run as the mutation starts (before optimistic update), e.g. mark a row as acting. */
  onStart?: (vars: TVars) => void;
  onSettled?: () => void;
};

/**
 * A mutation that is offline-first out of the box: it runs even when offline (React Query otherwise
 * pauses it), sends the write with an Idempotency-Key, and on a network failure queues it in the
 * durable outbox for replay on reconnect. It applies an optimistic cache edit immediately and rolls
 * it back only on a genuine server error — a queued write keeps its optimistic copy until it syncs.
 *
 * This is the standard way to make any write survive being offline; the per-call code stays a few
 * lines because everything repetitive lives here.
 */
export function useOfflineMutation<TVars, TData = unknown, TCache = unknown>(
  config: OfflineMutationConfig<TVars, TData, TCache>,
) {
  const queryClient = useQueryClient();
  const resolveUrl = (vars: TVars) =>
    typeof config.url === "function" ? config.url(vars) : config.url;

  return useMutation<MutateResult<TData>, unknown, TVars, { previous?: TCache }>({
    // Run even when offline so apiMutate can queue the write.
    networkMode: "always",
    mutationFn: (vars: TVars) =>
      apiMutate<TData>(resolveUrl(vars), {
        method: typeof config.method === "function" ? config.method(vars) : config.method,
        body: config.body?.(vars),
        userId: config.userId,
        label: config.label?.(vars),
      }),
    onMutate: async (vars) => {
      config.onStart?.(vars);
      if (!config.optimistic) return {};
      const { key, update } = config.optimistic;
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<TCache>(key);
      queryClient.setQueryData<TCache>(key, (current) => update(current, vars));
      return { previous };
    },
    onSuccess: (result, vars) => {
      if (result.queued) {
        toast.success(config.queuedMessage);
        config.onQueued?.(vars);
        return;
      }
      if (config.doneMessage) {
        toast.success(
          typeof config.doneMessage === "function" ? config.doneMessage(vars) : config.doneMessage,
        );
      }
      const invalidate = config.invalidateKey ?? config.optimistic?.key;
      if (invalidate) queryClient.invalidateQueries({ queryKey: invalidate });
      config.onDone?.(result.data, vars);
    },
    onError: (error, _vars, context) => {
      if (config.optimistic && context && "previous" in context) {
        queryClient.setQueryData(config.optimistic.key, context.previous);
      }
      toast.error(error instanceof BffApiError ? error.message : config.errorMessage);
    },
    onSettled: () => config.onSettled?.(),
  });
}
