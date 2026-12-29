const CACHE_NAME = "namaz-vakti-gen-v10-3-4-shell";

// These files are required for the app and update checker to work.
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./version.json",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

// Artwork is optional: cache it when it exists, but never fail installation if
// a particular image is not present in the repository.
const OPTIONAL_ASSETS = [
  "./rehber-3d.png",
  "./namaz-3d-kiyam.jpg",
  "./namaz-3d-ruku.jpg",
  "./namaz-3d-secde.jpg",
  "./namaz-3d-oturus.jpg",
  "./tema-klasik-yesil.jpg",
  "./tema-mavi-gokyuzu.jpg",
  "./tema-gun-batimi.jpg",
  "./tema-gece-mavisi.jpg"
];
const CACHEABLE_PATHS = new Set([...CORE_ASSETS, ...OPTIONAL_ASSETS].map(path =>
  new URL(path, self.registration.scope).pathname
));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Required files must all download successfully before this worker is ready.
    await cache.addAll(CORE_ASSETS);

    // Try optional images one by one. Missing images must not block the update.
    await Promise.all(OPTIONAL_ASSETS.map(async path => {
      try {
        const request = new Request(new URL(path, self.registration.scope), { cache: "no-store" });
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response);
      } catch (error) {
        // An optional image may not exist; leave it uncached and continue.
      }
    }));
  })());
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key =>
          (key.startsWith("namaz-vakti-okul-") || key.startsWith("namaz-vakti-gen-")) &&
          key !== CACHE_NAME
        )
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Never cache Supabase, external APIs, authentication, or third-party data.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  // Always retrieve the release manifest from the network so old clients can
  // discover the current published version.
  if (url.pathname.endsWith("/version.json")) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(new URL("./index.html", self.registration.scope), response.clone());
        }
        return response;
      } catch (error) {
        const cached = await cache.match(new URL("./index.html", self.registration.scope));
        if (cached) return cached;
        const root = await cache.match(new URL("./", self.registration.scope));
        if (root) return root;
        throw error;
      }
    })());
    return;
  }

  const isAppAsset = CACHEABLE_PATHS.has(url.pathname) || request.destination === "image";
  if (!isAppAsset) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(clients => {
    const target = new URL(event.notification.data?.url || "./", self.registration.scope).href;
    const existing = clients.find(client => client.url.startsWith(self.registration.scope));
    if (existing) return existing.focus();
    return self.clients.openWindow(target);
  }));
});
