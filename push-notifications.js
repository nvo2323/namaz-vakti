(function () {
  "use strict";

  const SUPABASE_URL = "https://gdwzsrvwsbydhjtpsuha.supabase.co";
  const SUPABASE_PUBLIC_KEY = "sb_publishable_xVjsaV5LP1nlq0zo6lBeZg_LlWDBTzr";
  const VAPID_PUBLIC_KEY = "BPXgDA-lZLy4YVEsSIzJFhz8lLBQFzWmeqUGXJtpUSHcH8-0kfJIo6qO1JOiyLY0OTvxYxvvgmx_XINwtDPm93A";
  const FUNCTION_URL = SUPABASE_URL + "/functions/v1/nvo-push";
  const ENABLED_KEY = "nvoPrayerPushEnabledV1";
  const INSTALLATION_KEY = "nvoPushInstallationIdV1";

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
            throw describePushSubscriptionError(retryError);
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
    const enabled = (() => {
      try { return localStorage.getItem(ENABLED_KEY) === "1"; } catch (_) { return false; }
    })();
    if (enabled) return await disable(context);
    return await enable(context);
  }

  async function test(context) {
    setStatus(context, "Deneme bildirimi gönderiliyor...");
    try {
      await callApi("test", { installationId: installationId() });
    } catch (error) {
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
    refreshSchedule: refreshSchedule,
    isEnabled: function () {
      try { return localStorage.getItem(ENABLED_KEY) === "1"; } catch (_) { return false; }
    }
  };
})();