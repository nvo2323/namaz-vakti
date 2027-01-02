(function () {
  "use strict";

  const SUPABASE_URL = "https://gdwzsrvwsbydhjtpsuha.supabase.co";
  const SUPABASE_PUBLIC_KEY = "sb_publishable_xVjsaV5LP1nlq0zo6lBeZg_LlWDBTzr";
  const VAPID_PUBLIC_KEY = "BPXgDA-lZLy4YVEsSIzJFhz8lLBQFzWmeqUGXJtpUSHcH8-0kfJIo6qO1JOiyLY0OTvxYxvvgmx_XINwtDPm93A";
  const FUNCTION_URL = SUPABASE_URL + "/functions/v1/nvo-push";
  const ENABLED_KEY = "nvoPrayerPushEnabledV1";
  const INSTALLATION_KEY = "nvoPushInstallationIdV1";
  const LAST_ERROR_KEY = "nvoPushLastErrorV1";

  function rememberLastError(error) {
    try {
      const original = error && error.cause instanceof Error ? error.cause : error;
      localStorage.setItem(LAST_ERROR_KEY, JSON.stringify({
        name: String(original && original.name || "Error").slice(0, 60),
        message: String(original && original.message || error || "Bilinmeyen hata").slice(0, 220),
        at: new Date().toISOString()
      }));
    } catch (_) {}
  }

  function clearLastError() {
    try { localStorage.removeItem(LAST_ERROR_KEY); } catch (_) {}
  }

  function readLastError() {
    try {
      const value = JSON.parse(localStorage.getItem(LAST_ERROR_KEY) || "null");
      if (!value || typeof value !== "object") return null;
      return {
        name: String(value.name || "").slice(0, 60),
        message: String(value.message || "").slice(0, 220),
        at: String(value.at || "").slice(0, 40)
      };
    } catch (_) { return null; }
  }

  function browserSummary() {
    const ua = navigator.userAgent || "";
    const match = ua.match(/(Edg|OPR|CriOS|Chrome|Firefox|Version)\/([0-9.]+)/);
    let name = "Bilinmeyen tarayıcı";
    if (match) {
      const labels = { Edg: "Edge", OPR: "Opera", CriOS: "Chrome iOS", Chrome: "Chrome", Firefox: "Firefox", Version: "Safari" };
      name = (labels[match[1]] || match[1]) + " " + match[2].split(".").slice(0, 2).join(".");
    }
    let platform = "Bilinmeyen sistem";
    if (/Android/i.test(ua)) platform = "Android";
    else if (/iPhone|iPad|iPod/i.test(ua)) platform = "iOS/iPadOS";
    else if (/Windows/i.test(ua)) platform = "Windows";
    else if (/Mac OS X|Macintosh/i.test(ua)) platform = "macOS";
    else if (/Linux/i.test(ua)) platform = "Linux";
    return { browser: name, platform: platform };
  }

  async function getDiagnostics() {
    const info = browserSummary();
    const report = {
      checkedAt: new Date().toISOString(),
      browser: info.browser,
      platform: info.platform,
      secureContext: !!window.isSecureContext,
      notificationApi: "Notification" in window,
      notificationPermission: ("Notification" in window) ? Notification.permission : "Desteklenmiyor",
      serviceWorkerApi: "serviceWorker" in navigator,
      serviceWorkerRegistered: false,
      serviceWorkerState: "",
      serviceWorkerScope: "",
      pushManagerAvailable: false,
      subscriptionExists: false,
      pushEndpointHost: "",
      installedApp: isInstalledApp(),
      localSettingEnabled: false,
      lastErrorName: "",
      lastErrorMessage: "",
      lastErrorAt: ""
    };
    try { report.localSettingEnabled = localStorage.getItem(ENABLED_KEY) === "1"; } catch (_) {}
    const last = readLastError();
    if (last) {
      report.lastErrorName = last.name;
      report.lastErrorMessage = last.message;
      report.lastErrorAt = last.at;
    }
    if (!report.secureContext || !report.serviceWorkerApi) return report;
    try {
      const registration = await navigator.serviceWorker.getRegistration(document.location.href);
      if (!registration) return report;
      report.serviceWorkerRegistered = true;
      report.serviceWorkerScope = new URL(registration.scope).pathname;
      report.serviceWorkerState = registration.active ? registration.active.state :
        (registration.installing ? "Kuruluyor" : (registration.waiting ? "Bekliyor" : "Etkin değil"));
      report.pushManagerAvailable = !!registration.pushManager;
      if (registration.pushManager) {
        const subscription = await registration.pushManager.getSubscription();
        report.subscriptionExists = !!subscription;
        if (subscription && subscription.endpoint) {
          try { report.pushEndpointHost = new URL(subscription.endpoint).hostname; } catch (_) {}
        }
      }
    } catch (error) {
      report.lastErrorName = String(error && error.name || "Error").slice(0, 60);
      report.lastErrorMessage = String(error && error.message || "Service Worker durumu okunamadı").slice(0, 220);
    }
    return report;
  }

  async function testLocal(context) {
    if (!("Notification" in window)) throw new Error("Bu tarayıcı yerel bildirimleri desteklemiyor.");
    if (Notification.permission !== "granted") {
      throw new Error("Önce “Vakit bildirimlerini aç” düğmesiyle bildirim iznini vermelisin.");
    }
    const registration = await getReadyRegistration();
    await registration.showNotification("Namaz Vakti GEN — Cihaz testi", {
      body: "Bu yerel test bildirimi cihazın bildirim gösterebildiğini kontrol eder. Uzak namaz vakti aboneliğini test etmez.",
      icon: "./icon-192.png",
      badge: "./icon-192.png",
      tag: "nvo-local-notification-test",
      renotify: false,
      data: { url: "./" }
    });
    setStatus(context, "Yerel test bildirimi tarayıcıya gösterilmek üzere gönderildi. Uzak Push aboneliği ayrıca test edilmelidir.");
    return true;
  }

  function setStatus(context, message) {
    if (context && typeof context.setStatus === "function") context.setStatus(message);
  }

  function applicationServerKey(value) {
    const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
    const binary = atob(padded);
    const result = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) result[i] = binary.charCodeAt(i);
    return result;
  }

  function installationId() {
    let value = "";
    try { value = localStorage.getItem(INSTALLATION_KEY) || ""; } catch (_) {}
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)) return value;
    if (!window.crypto || typeof window.crypto.randomUUID !== "function") throw new Error("Bu tarayıcı güvenli kurulum kimliği oluşturamıyor.");
    value = window.crypto.randomUUID();
    try { localStorage.setItem(INSTALLATION_KEY, value); } catch (_) {}
    return value;
  }

  async function callApi(action, payload) {
    const response = await fetch(FUNCTION_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLIC_KEY,
        "Authorization": "Bearer " + SUPABASE_PUBLIC_KEY
      },
      cache: "no-store",
      body: JSON.stringify(Object.assign({ action: action }, payload || {}))
    });
    let result = {};
    try { result = await response.json(); } catch (_) {}
    if (!response.ok) throw new Error(result.error || ("Bildirim sunucusu yanıt vermedi (" + response.status + ")."));
    return result;
  }

  function isIOS() {
    return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function isInstalledApp() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      navigator.standalone === true;
  }

  async function getReadyRegistration() {
    if (!window.isSecureContext || !("serviceWorker" in navigator)) {
      throw new Error("Bildirimler için güvenli HTTPS bağlantısı ve Service Worker desteği gerekir.");
    }
    const scopePath = new URL("./", document.baseURI).pathname;
    await navigator.serviceWorker.register(
      new URL("./sw.js", document.baseURI).href,
      { scope: scopePath, updateViaCache: "none" }
    );
    const registration = await navigator.serviceWorker.ready;
    if (!registration || !registration.pushManager) {
      throw new Error("Bu tarayıcı Web Push bildirimlerini desteklemiyor.");
    }
    return registration;
  }

  function describePushSubscriptionError(error) {
    const name = error && error.name ? String(error.name) : "";
    const message = error && error.message ? String(error.message) : "";
    if (name === "AbortError" || /push service|registration failed/i.test(message)) {
      return new Error(
        "Chrome'un bildirim servisi bu cihaz için abonelik oluşturamadı. Bu hata, istek Namaz Vakti GEN sunucusuna ulaşmadan tarayıcının Push servisinde oluşuyor. Chrome'u yeniden başlatıp güncel olduğundan emin ol; farklı bir internet bağlantısında bir kez daha dene. Aynı hata sürerse cihazın Chrome/Google Push bağlantısı incelenmeli."
      );
    }
    if (name === "NotAllowedError") {
      return new Error("Tarayıcı bildirim aboneliğine izin vermedi. Chrome ve Android bildirim izinlerini kontrol et.");
    }
    if (name === "InvalidStateError") {
      return new Error("Bildirim servisi henüz hazır değil. Sayfayı bir kez yenileyip yeniden dene.");
    }
    return error instanceof Error ? error : new Error("Bildirim aboneliği oluşturulamadı.");
  }

  async function enable(context) {
    const location = context && typeof context.getLocation === "function" ? context.getLocation() : null;
    if (!location || !Number.isFinite(Number(location.latitude)) || !Number.isFinite(Number(location.longitude))) {
      throw new Error("Önce Ana Sayfa bölümünden il ve ilçe seçip namaz vakitlerini hesapla.");
    }
    // Android ve masaüstü Chrome/Edge normal HTTPS sekmesinde de Web Push kullanabilir.
    // Ana ekrana ekleme şartı yalnızca iOS/iPadOS içindir.
    if (isIOS() && !isInstalledApp()) {
      throw new Error("iPhone/iPad'de bildirim için önce Safari Paylaş menüsünden Ana Ekrana Ekle ile uygulamayı kurmalısın.");
    }
    if (!("Notification" in window)) throw new Error("Bu tarayıcı bildirim iznini desteklemiyor.");

    let permission = Notification.permission;
    if (permission !== "granted") permission = await Notification.requestPermission();
    if (permission !== "granted") {
      throw new Error("Bildirim izni verilmedi. Telefonun site/uygulama bildirim ayarlarından izin vermelisin.");
    }

    const registration = await getReadyRegistration();
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      const subscribeOptions = {
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey(VAPID_PUBLIC_KEY)
      };
      try {
        subscription = await registration.pushManager.subscribe(subscribeOptions);
      } catch (firstError) {
        // Tarayıcı aboneliği oluşturup yanıtı kaybettiyse önce mevcut kaydı yeniden oku.
        try { subscription = await registration.pushManager.getSubscription(); } catch (_) {}
        if (!subscription) {
          const retryable = firstError && (
            firstError.name === "AbortError" ||
            /push service|registration failed/i.test(String(firstError.message || ""))
          );
          if (!retryable) throw firstError;
          // Geçici push-servisi hatalarında yalnızca bir kez tekrar dene.
          await new Promise(resolve => setTimeout(resolve, 800));
          try {
            subscription = await registration.pushManager.subscribe(subscribeOptions);
          } catch (retryError) {
            const described = describePushSubscriptionError(retryError);
            described.cause = retryError;
            throw described;
          }
        }
      }
    }

    await callApi("register", {
      installationId: installationId(),
      subscription: subscription.toJSON(),
      location: {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        name: String(location.name || "").slice(0, 100)
      }
    });

    try { localStorage.setItem(ENABLED_KEY, "1"); } catch (_) {}
    setStatus(context, "Bildirimler etkin. Sunucu seçtiğin ilçe merkezine göre beş vakti takip edecek ve her namazdan 10 dakika önce bildirim gönderecek.");
    return true;
  }

  async function disable(context) {
    const id = installationId();
    await callApi("remove", { installationId: id });
    let browserSubscriptionRemoved = true;
    try {
      const registration = await getReadyRegistration();
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) browserSubscriptionRemoved = await subscription.unsubscribe();
    } catch (error) {
      browserSubscriptionRemoved = false;
      console.warn("Tarayıcı aboneliği kaldırılamadı; sunucu tarafında kapatma tamamlandı:", error);
    }
    try { localStorage.setItem(ENABLED_KEY, "0"); } catch (_) {}
    setStatus(context, browserSubscriptionRemoved
      ? "Namaz vakti bildirimleri kapatıldı. Tarayıcı bildirim iznini ayrıca değiştirmedik."
      : "Sunucuda bildirimler kapatıldı. Tarayıcı aboneliğini bu kez kaldıramadık; yeniden etkinleştirmen gerekirse tekrar deneyebilirsin.");
    return false;
  }

  async function toggle(context) {
    try {
      const enabled = (() => {
        try { return localStorage.getItem(ENABLED_KEY) === "1"; } catch (_) { return false; }
      })();
      const result = enabled ? await disable(context) : await enable(context);
      clearLastError();
      return result;
    } catch (error) {
      rememberLastError(error);
      throw error;
    }
  }

  async function test(context) {
    setStatus(context, "Deneme bildirimi gönderiliyor...");
    try {
      await callApi("test", { installationId: installationId() });
    } catch (error) {
      rememberLastError(error);
      if (error && /Aktif bildirim aboneliği bulunamadı/i.test(String(error.message || error))) {
        try { localStorage.setItem(ENABLED_KEY, "0"); } catch (_) {}
        setStatus(context, "Sunucuda bu cihaz için etkin bir kayıt bulunamadı. Bildirimleri yeniden açıp kaydı tamamla.");
      }
      throw error;
    }
    setStatus(context, "Deneme bildirimi gönderildi. Telefonunun bildirim merkezini kontrol et.");
    return true;
  }

  async function refreshSchedule(context) {
    let enabled = false;
    try { enabled = localStorage.getItem(ENABLED_KEY) === "1"; } catch (_) {}
    if (!enabled) return false;
    const location = context && typeof context.getLocation === "function" ? context.getLocation() : null;
    if (!location || !Number.isFinite(Number(location.latitude)) || !Number.isFinite(Number(location.longitude))) return false;
    const registration = await getReadyRegistration();
    const subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      try { localStorage.setItem(ENABLED_KEY, "0"); } catch (_) {}
      setStatus(context, "Bildirim aboneliği bulunamadı. Yeniden bildirimleri açmalısın.");
      return false;
    }
    await callApi("register", {
      installationId: installationId(),
      subscription: subscription.toJSON(),
      location: {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        name: String(location.name || "").slice(0, 100)
      }
    });
    return true;
  }

  window.NVOPush = {
    toggle: toggle,
    test: test,
    testLocal: testLocal,
    getDiagnostics: getDiagnostics,
    refreshSchedule: refreshSchedule,
    isEnabled: function () {
      try { return localStorage.getItem(ENABLED_KEY) === "1"; } catch (_) { return false; }
    }
  };
})();