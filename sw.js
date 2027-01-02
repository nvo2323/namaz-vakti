/* Namaz Vakti GEN 10.3.23 — Fluent arayüz ve rehber başlangıcı. */
const CACHE_NAME = "namaz-vakti-gen-v10-3-25-shell";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./version.json",
  "./icon.svg",
  "./icon-192.png",
  "./icon-512.png",
  "./push-notifications.js"
];

// Küçük metinler çevrim dışı kullanım için isteğe bağlı indirilir.
const OPTIONAL_ASSETS = [
  "./hutbeler/index.json",
  "./hutbeler/2027-01-01-iyilikte-sebat-ve-sorumluluk.txt",
  "./risaleler/ozgun_01_kainati_okumak.txt",
  "./risaleler/ozgun_02_dua_ve_icsellik.txt",
  "./risaleler/ozgun_03_ilim_akil_ahlak.txt",
  "./risaleler/ozgun_04_sabir_umut_irade.txt",
  "./risaleler/ozgun_05_kardeslik_sorumluluk.txt"
];

// Büyük görseller ilk kurulumda topluca indirilmez; ilk istendiğinde önbelleğe alınır.
const RUNTIME_ASSETS = [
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
// İlk kurulum normal tamamlanır; sonraki sürümlerin kurulumu kullanıcı onayını bekler.
let installAllowed = !self.registration.active;
let releaseInstallGate = null;
const cacheablePaths = new Set([...CORE_ASSETS, ...OPTIONAL_ASSETS, ...RUNTIME_ASSETS].map(path => new URL(path, scopeURL).pathname));
const versionURL = new URL("./version.json", scopeURL);

async function fetchWithTimeout(request,timeoutMs=10000){
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{return await fetch(new Request(request,{signal:controller.signal}));}
  finally{clearTimeout(timer);}
}
self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
 
    // Yalnızca açılış için gerekli küçük dosyalar kurulum sırasında alınır.
    // Her istek zaman aşımına sahiptir; yavaş mobil bağlantı kurulumu kilitlemez.
    await Promise.all(CORE_ASSETS.map(async path => {
      const request = new Request(new URL(path, scopeURL), { cache: "reload" });
      try {
        const response = await fetchWithTimeout(request, 12000);
        if (!response.ok || response.type === "opaque") throw new Error("HTTP " + response.status + " — " + path);
        await cache.put(request, response);
      } catch (error) {
        if (path === "./index.html" || path === "./version.json") throw error;
        console.warn("Çekirdek olmayan dosya önbelleğe alınamadı:", path, error);
      }
    }));

    // TXT metinleri küçük dosyalardır; her biri en fazla 5 saniye bekletilir.
    await Promise.all(OPTIONAL_ASSETS.map(async path => {
      try {
        const request = new Request(new URL(path, scopeURL), { cache: "reload" });
        const response = await fetchWithTimeout(request, 5000);
        if (response.ok && response.type !== "opaque") await cache.put(request, response);
      } catch (_) {
        // İsteğe bağlı metinler sonradan ağdan alınabilir; kurulum devam eder.
      }
    }));

    const existingCaches = await caches.keys();
    const legacyBridge = existingCaches.some(name => /-v10-3-17(?:-r\d+)?-shell$/.test(name));
    const maintenanceBridge = existingCaches.some(name => name === "namaz-vakti-gen-v10-3-20-shell");
    if (maintenanceBridge) {
      installAllowed = true;
      await self.skipWaiting();
    }
    if (self.registration.active && !legacyBridge && !maintenanceBridge && !installAllowed) {
      await new Promise(resolve => {
        releaseInstallGate = resolve;
        if (installAllowed) {
          releaseInstallGate = null;
          resolve();
        }
      });
    }
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "ALLOW_INSTALL") {
    installAllowed = true;
    if (releaseInstallGate) {
      const release = releaseInstallGate;
      releaseInstallGate = null;
      release();
    }
  }
  if (event.data?.type === "SKIP_WAITING") {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter(key => (key.startsWith("namaz-vakti-okul-") || key.startsWith("namaz-vakti-gen-")) && key !== CACHE_NAME)
      .map(key => caches.delete(key)));
    await self.clients.claim();
    // Açık eski uygulama sekmelerini yeni kök index.html dosyasına geçir.
    const clients = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    await Promise.all(clients.map(async client => {
      try {
        const clientURL = new URL(client.url);
        if (clientURL.origin === scopeURL.origin && clientURL.href.startsWith(scopeURL.href)) {
          await client.navigate(client.url);
        }
      } catch (_) {
        // Tek bir sekmenin yenilenememesi diğer kullanıcıların geçişini durdurmaz.
      }
    }));
  })());
});

self.addEventListener("message", event => {
  if (event.data?.type === "GET_RELEASE_VERSION" && event.ports?.[0]) {
    event.ports[0].postMessage({ cacheName: CACHE_NAME, version: "10.3.25" });
  }
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname.endsWith("/sw.js")) return;

  const offlineTextPath = url.pathname.includes("/risaleler/") || url.pathname.includes("/hutbeler/");
  if (offlineTextPath) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        const fresh = await fetch(new Request(request, { cache: "no-store" }));
        if (fresh.ok && fresh.type !== "opaque") await cache.put(request, fresh.clone());
        return fresh;
      } catch (_) {
        const cached = await cache.match(request);
        if (cached) return cached;
        return new Response("Metin dosyası bulunamadı.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
    })());
    return;
  }

  if (url.pathname === versionURL.pathname) {
    event.respondWith(fetch(new Request(request, { cache: "no-store" })));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(new URL("./index.html", scopeURL));
      if (cached) return cached;
      return fetch(new Request(request, { cache: "no-store" }));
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


self.addEventListener("push", event => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch (_) {
    payload = { body: event.data ? event.data.text() : "" };
  }
  const title = typeof payload.title === "string" ? payload.title : "Namaz Vakti GEN";
  const body = typeof payload.body === "string" ? payload.body : "Namaz vakti hatırlatması.";
  const tag = typeof payload.tag === "string" ? payload.tag : "nvo-web-push";
  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "./icon-192.png",
    badge: "./icon-192.png",
    tag,
    renotify: false,
    data: { url: typeof payload.url === "string" ? payload.url : "./" }
  }));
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
