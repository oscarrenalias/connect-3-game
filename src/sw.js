/* global files, release */
// tools/worker.js supplies the file hashes and release ID at build time.
const scope = self.registration.scope;
const prefix = "wardens-hall:" + scope + ":";
const current = prefix + release;

self.addEventListener("install", (event) => {
  // addAll is atomic. A partial rollout must never replace a playable build.
  const requests = Object.entries(files).map(
    ([path, integrity]) =>
      new Request(new URL(path, scope), { cache: "no-cache", integrity }),
  );
  event.waitUntil(caches.open(current).then((cache) => cache.addAll(requests)));
});

self.addEventListener("message", (event) => {
  if (event.data !== "activate-at-menu") return;
  // Another tab might still be using the previous release's lazy modules.
  event.waitUntil(
    self.clients.matchAll({ includeUncontrolled: true }).then((windows) => {
      if (
        !windows.some(
          (w) => w.url.startsWith(scope) && w.id !== event.source.id,
        )
      )
        return self.skipWaiting();
    }),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const name of await caches.keys()) {
        if (name.startsWith(prefix) && name !== current)
          await caches.delete(name);
      }
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  let path = request.url.slice(scope.length);
  // Only game navigations share the entry document. Keep the query in the URL.
  if (request.mode === "navigate" && /^(index\.html)?(\?|$)/.test(path))
    path = "index.html";
  if (!Object.hasOwn(files, path)) return;
  event.respondWith(
    caches
      .match(new URL(path, scope), { cacheName: current })
      .then((response) => response || fetch(request)),
  );
});
