/*
 * KSM HRM — service worker (Phase A of the offline-first program).
 *
 * Responsibilities, deliberately narrow:
 *  - precache the offline fallback + icons so the app can always answer a navigation;
 *  - cache the static build assets (/_next/static, fonts, images) so the shell loads offline;
 *  - serve visited pages from cache when the network is down, falling back to /offline.html.
 *
 * NON-goal, on purpose: this worker NEVER caches /api/* responses. Employee, payroll and medical
 * data are confidential; they are handled by the data layer (React Query / RxDB) with their own
 * retention and purge-on-logout rules, not stashed in an opaque HTTP cache. Keeping the SW out of
 * /api/* is what makes this layer safe to ship before the encrypted local store exists.
 *
 * Hand-written rather than generated (Serwist needs webpack; the app builds with Turbopack) and to
 * keep the caching rules auditable.
 */

const VERSION = "paie-v1";
const SHELL_CACHE = `${VERSION}-shell`;
const ASSET_CACHE = `${VERSION}-assets`;
const PAGE_CACHE = `${VERSION}-pages`;

const PRECACHE = ["/offline.html", "/icon-192.png", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // addAll is atomic; if one entry 404s the whole install fails, so keep this list minimal.
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

// Let the app trigger an immediate activation, or wipe every cache on logout / org switch.
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data === "CLEAR_CACHES") {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))));
  }
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    /\.(?:js|css|woff2?|ttf|otf|png|jpg|jpeg|svg|gif|webp|ico)$/.test(url.pathname)
  );
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Confidential — never cached by the service worker. Let the network handle it as-is.
  if (url.pathname.startsWith("/api/")) return;

  // Page navigations: network-first so a signed-in user always gets fresh HTML online,
  // fall back to the last cached copy, then to the branded offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(PAGE_CACHE).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          return cached || caches.match("/offline.html");
        }),
    );
    return;
  }

  // Build assets: cache-first, and refresh in the background (stale-while-revalidate).
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const network = fetch(request)
          .then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(ASSET_CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
  }
});
