/* Namaz Vakti GEN 10.3.6 — explicit, user-approved release activation. */
const CACHE_NAME = "namaz-vakti-gen-v10-3-6-shell";
const RELEASE_INDEX = "./releases/10.3.6/index.html";
const CORE_ASSETS = [
  RELEASE_INDEX,
  "./releases/10.3.6/manifest.webmanifest",
  "./version.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png"
];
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
const scopeURL = new URL(self.registration.scope);
const releaseIndexURL = new URL(RELEASE_INDEX, scopeURL);
const versionURL = new URL("./version.json", scopeURL);
const cacheablePaths = new Set([...CORE_ASSETS, ...OPTIONAL_ASSETS].map(path =>
  new URL(path, scopeURL).pathname
));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const requests = CORE_ASSETS.map(path => new Request(new URL(path, scopeURL), { cache: "reload" }));
      await cache.addAll(requests);
    } catch (error) {
      await caches.delete(CACHE_NAME);
      throw error;
    }
    await Promise.all(OPTIONAL_ASSETS.map(async path => {
      try {
        const request = new Request(new URL(path, scopeURL), { cache: "reload" });
        const response = await fetch(request);
        if (response.ok && response.type !== "opaque") await cache.put(request, response);
      } catch (_) {
        // Optional local artwork cannot block the release update.
      }
    }));
    // Deliberately no skipWaiting() here. Existing users stay on their active release.
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "SKIP_WAITING") {
    // This message is sent by the visible "Güncellemeyi yükle" button only.
    event.waitUntil(self.skipWaiting());
  }
  if (event.data?.type === "GET_RELEASE_VERSION" && event.ports?.[0]) {
    event.ports[0].postMessage({ cacheName: CACHE_NAME });
  }
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    // Activation only occurs on first install or after an explicit user approval.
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

  if (url.pathname === versionURL.pathname) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cachedRelease = await cache.match(releaseIndexURL);
      if (cachedRelease) return cachedRelease;
      // The release page is mandatory at install time; this is a defensive fallback.
      const response = await fetch(new Request(releaseIndexURL, { cache: "no-store" }));
      if (response.ok) await cache.put(releaseIndexURL, response.clone());
      return response;
    })());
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

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil((async () => {
    let target = new URL("./", scopeURL);
    try {
      const candidate = new URL(event.notification.data?.url || "./", scopeURL);
      if (candidate.origin === self.location.origin && candidate.href.startsWith(scopeURL.href)) target = candidate;
    } catch (_) {}
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = clients.find(client => client.url.startsWith(scopeURL.href));
    if (existing) return existing.focus();
    return self.clients.openWindow(target.href);
  })());
});
