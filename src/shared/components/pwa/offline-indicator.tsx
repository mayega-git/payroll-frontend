"use client";

import { WifiOff } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

/**
 * Thin banner pinned to the bottom of the viewport while the browser reports no connection.
 * It is the honest signal the offline-first program needs: the app keeps working on local data,
 * and the user knows why some actions are held back until they reconnect.
 */
export function OfflineIndicator() {
  const t = useTranslations("common.offline");
  const [offline, setOffline] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    const set = (v: boolean) => {
      if (!cancelled) setOffline(v);
    };

    // navigator.onLine only means "has a network interface", and after a service-worker-served
    // navigation it can briefly read true while actually offline — the exact offline-first case
    // (reopening the installed app with no connection). So we confirm with a tiny same-origin
    // reachability probe rather than trusting the flag alone.
    const probe = async () => {
      if (!navigator.onLine) return set(true);
      try {
        await fetch(`/icon-192.png?ping=${Date.now()}`, { method: "HEAD", cache: "no-store" });
        set(false);
      } catch {
        set(true);
      }
    };

    probe();
    window.addEventListener("online", probe);
    window.addEventListener("offline", () => set(true));
    return () => {
      cancelled = true;
      window.removeEventListener("online", probe);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-[60] border-t border-amber-500/30 bg-amber-50/95 backdrop-blur"
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center gap-2.5 px-6 py-2.5">
        <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
        <span className="text-[13px] font-semibold text-amber-900">{t("title")}</span>
        <span className="hidden text-[12.5px] text-amber-800/90 sm:inline">— {t("message")}</span>
      </div>
    </div>
  );
}
