const CACHE_NAME = "dormboard-offline-v2";

self.addEventListener("install", (event) => {
  const scopeUrl = new URL("./", self.registration.scope);
  const precacheUrls = [
    scopeUrl.toString(),
    new URL("./manifest.webmanifest", scopeUrl).toString(),
    new URL("./icons/icon-192.png", scopeUrl).toString(),
    new URL("./icons/icon-512.png", scopeUrl).toString(),
  ];

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(precacheUrls))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Network-first (bypassing browser HTTP cache) so GitHub Pages updates appear immediately
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request, { cache: "no-cache" })
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return caches.match(new URL("./", self.registration.scope).toString());
        })
    );
    return;
  }

  // Stale-while-revalidate for static assets & Next.js chunks
  event.respondWith(
    caches.match(request).then((cached) => {
      const fetchPromise = fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);

      return cached || fetchPromise;
    })
  );
});
