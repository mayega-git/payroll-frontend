"use client";

import { useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, RotateCw, UploadCloud } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { useSession } from "@ksm/shared/components/providers/session-provider";
import {
  flushOutbox,
  retryOutboxItem,
  subscribeOutbox,
  type OutboxItem,
} from "@ksm/shared/lib/outbox";

/**
 * Drives the offline write queue and shows its status.
 *
 * It replays queued writes for the current user on mount, whenever the connection returns, and on a
 * slow timer; after anything flushes it invalidates the query cache so the screen swaps the
 * optimistic copy for the server's. Renders a small badge only while writes are pending or rejected.
 */
export function OutboxSync() {
  const t = useTranslations("common.sync");
  const { session } = useSession();
  const userId = session?.user.userId;
  const queryClient = useQueryClient();
  const [items, setItems] = React.useState<OutboxItem[]>([]);

  React.useEffect(() => subscribeOutbox(setItems), []);

  React.useEffect(() => {
    if (!userId) return;
    const run = () => {
      flushOutbox(userId).then((flushed) => {
        if (flushed > 0) queryClient.invalidateQueries();
      });
    };
    run();
    window.addEventListener("online", run);
    const timer = window.setInterval(run, 20_000);
    return () => {
      window.removeEventListener("online", run);
      window.clearInterval(timer);
    };
  }, [userId, queryClient]);

  const mine = items.filter((item) => item.userId === userId);
  const pending = mine.filter((item) => item.status === "pending").length;
  const rejected = mine.filter((item) => item.status === "rejected");

  if (pending === 0 && rejected.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[70] w-[300px] rounded-[14px] border border-line bg-white p-3 shadow-lg-brand">
      {pending > 0 && (
        <div className="flex items-center gap-2.5 text-[13px] text-ink-2">
          <UploadCloud className="h-4 w-4 shrink-0 text-orange-500" />
          <span className="font-semibold">{t("pending", { n: pending })}</span>
        </div>
      )}
      {rejected.length > 0 && (
        <div className="mt-2 space-y-1.5 border-t border-line-soft pt-2">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-danger-600">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {t("rejected", { n: rejected.length })}
          </div>
          {rejected.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => userId && retryOutboxItem(item.id)}
              className="flex w-full items-center justify-between gap-2 rounded-[8px] bg-bg-soft px-2 py-1.5 text-left text-[12px] text-ink-2 hover:bg-line-soft"
            >
              <span className="truncate">{item.label ?? item.url}</span>
              <RotateCw className="h-3.5 w-3.5 shrink-0 text-ink-3" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
