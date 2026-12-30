const CACHE_NAME = "namaz-vakti-gen-v10-3-5-r1-shell";

// Required files: failure to cache one removes the incomplete new cache.
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./version.json",
  "./manifest.webmanifest",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];

// Optional local artwork. Each item is attempted separately so a missing image
// never prevents the app shell or update mechanism from installing.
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
    try {
      await cache.addAll(CORE_ASSETS);
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    }
    await Promise.all(OPTIONAL_ASSETS.map(async path => {
      try {
        const request = new Request(new URL(path, self.registration.scope), { cache: "no-store" });
        const response = await fetch(request);
        if (response.ok && response.type !== "opaque") await cache.put(request, response);
      } catch (_) {
        // Optional art must not block installation.
      }
    }));
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
  if (event.data?.type === "GET_RELEASE_VERSION" && event.ports?.[0]) {
    event.ports[0].postMessage({ cacheName: CACHE_NAME });
  }
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => (key.startsWith("namaz-vakti-okul-") || key.startsWith("namaz-vakti-gen-")) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  if (url.pathname.endsWith("/version.json")) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(new URL("./index.html", self.registration.scope), response.clone());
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

  // Only known app-shell paths are cached; arbitrary same-origin images are not.
  if (!CACHEABLE_PATHS.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type !== "opaque") await cache.put(request, response.clone());
    return response;
  })());
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    let target = new URL("./", self.registration.scope);
    try {
      const candidate = new URL(event.notification.data?.url || "./", self.registration.scope);
      if (candidate.origin === self.location.origin && candidate.href.startsWith(self.registration.scope)) target = candidate;
    } catch (_) {}
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = clients.find(client => client.url.startsWith(self.registration.scope));
    if (existing) return existing.focus();
    return self.clients.openWindow(target.href);
  })());
});
