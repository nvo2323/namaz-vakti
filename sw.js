/* Namaz Vakti GEN 10.3.20 — bakım modu. */
const CACHE_NAME = "namaz-vakti-gen-v10-3-20-shell";
const scopeURL = new URL(self.registration.scope);
const MAINTENANCE_URL = new URL("./", scopeURL);
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./version.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];
const cacheablePaths = new Set(CORE_ASSETS.map(path => new URL(path, scopeURL).pathname));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(CORE_ASSETS.map(async path => {
      const request = new Request(new URL(path, scopeURL), { cache: "reload" });
      const response = await fetch(request);
      if (response.ok && response.type !== "opaque") {
        await cache.put(request, response);
      } else if (path === "./index.html" || path === "./") {
        throw new Error("Bakım ekranı önbelleğe alınamadı: " + path);
      }
    }));
    // Bakım sürümü eski uygulamanın kullanıcı onaylı güncelleme beklemesini aşar.
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => (key.startsWith("namaz-vakti-okul-") || key.startsWith("namaz-vakti-gen-")) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();

    // Aynı uygulamayı açık tutan çevrim içi sekmeleri bakım ekranına yönlendir.
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    await Promise.all(clients.map(async client => {
      try {
        const clientURL = new URL(client.url);
        if (clientURL.origin === scopeURL.origin && clientURL.href.startsWith(scopeURL.href)) {
          await client.navigate(MAINTENANCE_URL.href);
        }
      } catch (_) {}
    }));
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") event.waitUntil(self.skipWaiting());
  if (event.data?.type === "GET_RELEASE_VERSION" && event.ports?.[0]) {
    event.ports[0].postMessage({ cacheName: CACHE_NAME, version: "10.3.20" });
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith("/sw.js")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(new Request(request, { cache: "no-store" }));
        if (fresh.ok && fresh.type !== "opaque") {
          await cache.put(new Request(MAINTENANCE_URL.href), fresh.clone());
          return fresh;
        }
      } catch (_) {}
      return (await cache.match(new Request(MAINTENANCE_URL.href))) ||
        (await cache.match(new URL("./index.html", scopeURL))) ||
        new Response("Namaz Vakti GEN bakımda. Lütfen 1 saat sonra tekrar gelin.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }
        });
    })());
    return;
  }

  if (url.pathname === new URL("./version.json", scopeURL).pathname) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })));
    return;
  }

  if (!cacheablePaths.has(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;
    const response = await fetch(request);
    if (response.ok && response.type !== "opaque") await cache.put(request, response.clone());
    return response;
  })());
});