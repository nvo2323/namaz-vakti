const CACHE_NAME = "namaz-vakti-gen-v10-3-3-shell";
const APP_SHELL = [
  "./", "./index.html", "./version.json", "./manifest.webmanifest",
  "./icon.svg", "./icon-192.png", "./icon-512.png", "./rehber-3d.png",
  "./namaz-3d-kiyam.jpg", "./namaz-3d-ruku.jpg", "./namaz-3d-secde.jpg", "./namaz-3d-oturus.jpg",
  "./tema-klasik-yesil.jpg", "./tema-mavi-gokyuzu.jpg", "./tema-gun-batimi.jpg", "./tema-gece-mavisi.jpg"
];

// A new worker downloads its complete shell but WAITS until the user presses
// the full-screen update button. This prevents surprise background updates.
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => (key.startsWith("namaz-vakti-okul-") || key.startsWith("namaz-vakti-gen-")) && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith("/sw.js")) return;

  // Never use a cached release manifest: old clients must see the new version.
  if (url.pathname.endsWith("/version.json")) {
    event.respondWith(fetch(new Request(request, {cache:"no-store"})));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put("./index.html", copy));
        }
        return response;
      }).catch(() => caches.match("./index.html").then(response => response || caches.match("./")))
    );
    return;
  }

  if (APP_SHELL.some(path => new URL(path, self.registration.scope).pathname === url.pathname)) {
    event.respondWith(
      caches.match(request).then(cached => cached || fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }))
    );
  }
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({type:"window", includeUncontrolled:true}).then(clients => {
    const target = new URL(event.notification.data?.url || "./", self.registration.scope).href;
    const existing = clients.find(client => client.url.startsWith(self.registration.scope));
    if (existing) return existing.focus();
    return self.clients.openWindow(target);
  }));
});
