"use client";

import * as React from "react";

/**
 * Registers the app's service worker (`/sw.js`) once, on the client, in production only.
 *
 * Kept out of development because a live service worker caches aggressively and makes hot-reload
 * confusing. Each app ships its own `/sw.js` and mounts this once in the root layout.
 */
export function ServiceWorkerRegistrar() {
  React.useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .then((registration) => {
          // A new worker took over: it becomes active on the next navigation, nothing to force here.
          registration.addEventListener("updatefound", () => {
            const installing = registration.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" && navigator.serviceWorker.controller) {
                installing.postMessage("SKIP_WAITING");
              }
            });
          });
        })
        .catch(() => {
          // A failed registration must never break the app; offline support is progressive.
        });
    };

    // Register after load so it never competes with first paint / hydration.
    if (document.readyState === "complete") {
      register();
    } else {
      window.addEventListener("load", register, { once: true });
    }
  }, []);

  return null;
}

/** Tells the active service worker to wipe every cache — call on logout and org switch. */
export function clearServiceWorkerCaches() {
  if (typeof navigator === "undefined" || !navigator.serviceWorker?.controller) return;
  navigator.serviceWorker.controller.postMessage("CLEAR_CACHES");
}
