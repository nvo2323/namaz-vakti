const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SECRET_KEYS_RAW = Deno.env.get("SUPABASE_SECRET_KEYS") || "{}";
let SECRET_KEYS: Record<string, string> = {};
try { SECRET_KEYS = JSON.parse(SECRET_KEYS_RAW); } catch { SECRET_KEYS = {}; }
const SERVICE_KEY = SECRET_KEYS.default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const APP_ORIGIN = "https://nvo2323.github.io";
const ISTANBUL_TZ = "Europe/Istanbul";
const ENCODER = new TextEncoder();

class PushDeliveryError extends Error {
  status: number;
  constructor(status: number) {
    super("Push service HTTP " + status);
    this.status = status;
  }
}

class RequestGuardError extends Error {
  status: number;
  retryAfter?: number;
  constructor(status: number, message: string, retryAfter?: number) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function json(
  data: unknown,
  status = 200,
  origin = APP_ORIGIN,
  extraHeaders: Record<string, string> = {}
) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin"
  });
  if (origin) headers.set("Access-Control-Allow-Origin", origin);
  for (const [key, value] of Object.entries(extraHeaders)) headers.set(key, value);
  return new Response(JSON.stringify(data), { status, headers });
}

function corsOrigin(req: Request) {
  const origin = req.headers.get("origin");
  return origin === APP_ORIGIN ? APP_ORIGIN : "";
}

async function adminRequest(pathOrUrl: string, init: RequestInit = {}) {
  if (!SUPABASE_URL || !SERVICE_KEY) throw new Error("Sunucu anahtarları yüklenemedi.");
  const url = pathOrUrl.startsWith("http") ? pathOrUrl : SUPABASE_URL + "/rest/v1/" + pathOrUrl;
  const headers = new Headers(init.headers || {});
  headers.set("apikey", SERVICE_KEY);
  headers.set("Authorization", "Bearer " + SERVICE_KEY);
  headers.set("Content-Type", "application/json");
  const response = await fetch(url, { ...init, headers, redirect: "error" });
  const raw = await response.text();
  if (!response.ok) throw new Error("Database HTTP " + response.status + ": " + raw.slice(0, 300));
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return raw; }
}

async function rpc(name: string, args: Record<string, unknown> = {}) {
  return await adminRequest("rpc/" + name, { method: "POST", body: JSON.stringify(args) });
}

async function readRequestJson(req: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const contentType = (req.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new RequestGuardError(415, "İstek JSON biçiminde olmalı.");
  }
  const declaredLength = req.headers.get("content-length");
  if (declaredLength !== null) {
    const length = Number(declaredLength);
    if (Number.isFinite(length) && length > maxBytes) {
      throw new RequestGuardError(413, "İstek boyutu izin verilen sınırı aşıyor.");
    }
  }
  const reader = req.body?.getReader();
  if (!reader) throw new RequestGuardError(400, "İstek gövdesi boş.");
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try { await reader.cancel(); } catch (_) {}
      throw new RequestGuardError(413, "İstek boyutu izin verilen sınırı aşıyor.");
    }
    chunks.push(value);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(concatBytes(...chunks)));
  } catch (_) {
    throw new RequestGuardError(400, "Geçersiz JSON isteği.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new RequestGuardError(400, "İstek biçimi geçersiz.");
  }
  return parsed as Record<string, unknown>;
}

async function enforceRateLimit(req: Request, action: "register" | "test") {
  // Supabase'in Cloudflare geçidinin eklediği istemci IP başlığını kullan.
  // Ham IP saklanmaz; yalnızca sunucu anahtarıyla HMAC özeti veritabanına gider.
  const clientIp = req.headers.get("cf-connecting-ip")?.trim() || "";
  if (!clientIp || clientIp.length > 64) {
    throw new RequestGuardError(503, "İstek kaynağı doğrulanamadı. Lütfen tekrar dene.");
  }
  const hmacKey = await crypto.subtle.importKey(
    "raw",
    ENCODER.encode(SERVICE_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const digest = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, ENCODER.encode(clientIp)));
  const ipHash = Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
  const allowed = await rpc("nvo_consume_push_rate_limit", {
    p_ip_hash: ipHash,
    p_action: action
  });
  if (allowed !== true) {
    throw new RequestGuardError(
      429,
      action === "register"
        ? "Çok sık bildirim kaydı isteği gönderildi. Biraz bekleyip yeniden dene."
        : "Çok sık deneme bildirimi istendi. Daha sonra yeniden dene.",
      action === "register" ? 60 : 3600
    );
  }
}

function b64url(bytes: Uint8Array) {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromB64url(value: string) {
  const normal = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normal + "=".repeat((4 - normal.length % 4) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

function concatBytes(...parts: Uint8Array[]) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const result = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

async function hkdf(ikm: Uint8Array, salt: Uint8Array, info: Uint8Array, length: number) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt, info },
    key,
    length * 8
  );
  return new Uint8Array(bits);
}

function uint32be(value: number) {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value, false);
  return out;
}

async function loadVapidConfig() {
  const config = await rpc("nvo_get_push_vapid_config");
  if (!config || !config.privateJwk) throw new Error("VAPID anahtarı Vault içinde bulunamadı.");
  return config as { privateJwk: JsonWebKey; subject: string };
}

async function makeVapidToken(endpoint: URL, config: { privateJwk: JsonWebKey; subject: string }) {
  const jwk = config.privateJwk;
  const publicBytes = concatBytes(Uint8Array.of(4), fromB64url(String(jwk.x)), fromB64url(String(jwk.y)));
  const publicKey = b64url(publicBytes);
  const header = b64url(ENCODER.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = b64url(ENCODER.encode(JSON.stringify({
    aud: endpoint.origin,
    exp: Math.floor(Date.now() / 1000) + 12 * 60 * 60,
    sub: config.subject
  })));
  const unsigned = header + "." + claims;
  const signingKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign"]
  );
  const signature = new Uint8Array(await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    signingKey,
    ENCODER.encode(unsigned)
  ));
  return { token: unsigned + "." + b64url(signature), publicKey };
}

async function encryptWebPush(subscription: { p256dh: string; auth: string }, payload: unknown) {
  const userPublic = fromB64url(subscription.p256dh);
  const authSecret = fromB64url(subscription.auth);
  if (userPublic.length !== 65 || authSecret.length < 16) throw new Error("Push abonelik anahtarları geçersiz.");

  const ephemeral = await crypto.subtle.generateKey(
    { name: "ECDH", namedCurve: "P-256" },
    true,
    ["deriveBits"]
  );
  const serverPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ephemeral.publicKey));
  const userPublicKey = await crypto.subtle.importKey(
    "raw",
    userPublic,
    { name: "ECDH", namedCurve: "P-256" },
    false,
    []
  );
  const sharedSecret = new Uint8Array(await crypto.subtle.deriveBits(
    { name: "ECDH", public: userPublicKey },
    ephemeral.privateKey,
    256
  ));

  const keyInfo = concatBytes(
    ENCODER.encode("WebPush: info\u0000"),
    userPublic,
    serverPublic
  );
  const inputKeyMaterial = await hkdf(sharedSecret, authSecret, keyInfo, 32);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const contentKey = await hkdf(
    inputKeyMaterial,
    salt,
    ENCODER.encode("Content-Encoding: aes128gcm\u0000"),
    16
  );
  const nonce = await hkdf(
    inputKeyMaterial,
    salt,
    ENCODER.encode("Content-Encoding: nonce\u0000"),
    12
  );
  const aesKey = await crypto.subtle.importKey("raw", contentKey, { name: "AES-GCM" }, false, ["encrypt"]);
  const cleartext = concatBytes(ENCODER.encode(JSON.stringify(payload)), Uint8Array.of(2));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: nonce, tagLength: 128 },
    aesKey,
    cleartext
  ));
  return concatBytes(salt, uint32be(4096), Uint8Array.of(serverPublic.length), serverPublic, ciphertext);
}

async function sendWebPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: unknown,
  config: { privateJwk: JsonWebKey; subject: string }
) {
  const endpoint = new URL(subscription.endpoint);
  if (endpoint.protocol !== "https:") throw new Error("Push endpoint HTTPS değil.");
  const vapid = await makeVapidToken(endpoint, config);
  const body = await encryptWebPush(subscription, payload);
  const response = await fetch(endpoint.toString(), {
    method: "POST",
    redirect: "error",
    headers: {
      "Authorization": "vapid t=" + vapid.token + ", k=" + vapid.publicKey,
      "TTL": "600",
      "Content-Encoding": "aes128gcm",
      "Content-Type": "application/octet-stream",
      "Urgency": "normal"
    },
    body
  });
  if (!response.ok) throw new PushDeliveryError(response.status);
}

function safeEndpoint(value: unknown) {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const allowed =
      host === "fcm.googleapis.com" ||
      host === "web.push.apple.com" ||
      host === "push.services.mozilla.com" ||
      host.endsWith(".push.services.mozilla.com");
    return url.protocol === "https:" && allowed && !url.username && !url.password;
  } catch { return false; }
}

function validInstallationId(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function formatPrayerMinute(value: number | null) {
  if (value === null || !Number.isFinite(value)) return "--:--";
  const total = ((Math.round(value) % 1440) + 1440) % 1440;
  return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
}

function solarTerms(year: number, monthIndex: number, day: number) {
  const dayOfYear = Math.floor((Date.UTC(year, monthIndex, day) - Date.UTC(year, 0, 0)) / 86400000);
  const daysThisYear = (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 366 : 365;
  const gamma = 2 * Math.PI / daysThisYear * (dayOfYear - 1);
  const eqTime = 229.18 * (
    0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) -
    0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)
  );
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  return { eqTime, decl };
}

function solarHourAngle(altitudeDegrees: number, latitudeRadians: number, declinationRadians: number) {
  const rad = altitudeDegrees * Math.PI / 180;
  const denominator = Math.cos(latitudeRadians) * Math.cos(declinationRadians);
  if (Math.abs(denominator) < 1e-9) return null;
  const cosH = (Math.sin(rad) - Math.sin(latitudeRadians) * Math.sin(declinationRadians)) / denominator;
  if (cosH < -1 || cosH > 1) return null;
  return Math.acos(Math.min(1, Math.max(-1, cosH))) * 180 / Math.PI;
}

function calculatePrayerRecord(year: number, monthIndex: number, day: number, latitude: number, longitude: number) {
  const terms = solarTerms(year, monthIndex, day);
  const lat = latitude * Math.PI / 180;
  const solarNoon = 720 - 4 * longitude - terms.eqTime + 180;
  const fajrAngle = solarHourAngle(-18, lat, terms.decl);
  const sunriseAngle = solarHourAngle(-0.833, lat, terms.decl);
  const ishaAngle = solarHourAngle(-17, lat, terms.decl);
  const asrAltitude = Math.atan(1 / (1 + Math.tan(Math.abs(lat - terms.decl)))) * 180 / Math.PI;
  const asrAngle = solarHourAngle(asrAltitude, lat, terms.decl);
  const date = year + "-" + String(monthIndex + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
  return {
    date,
    Imsak: fajrAngle === null ? "--:--" : formatPrayerMinute(solarNoon - fajrAngle * 4),
    Ogle: formatPrayerMinute(solarNoon + 5),
    Ikindi: asrAngle === null ? "--:--" : formatPrayerMinute(solarNoon + asrAngle * 4 + 4),
    Aksam: sunriseAngle === null ? "--:--" : formatPrayerMinute(solarNoon + sunriseAngle * 4 + 7),
    Yatsi: ishaAngle === null ? "--:--" : formatPrayerMinute(solarNoon + ishaAngle * 4)
  };
}

function todayPartsInIstanbul(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ISTANBUL_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(now);
  const get = (kind: string) => Number(parts.find((item) => item.type === kind)?.value || 0);
  return { year: get("year"), month: get("month"), day: get("day") };
}

async function refreshSubscriptionSchedule(subscription: {
  id: string; latitude: number; longitude: number; location_name: string
}) {
  const now = new Date();
  const start = todayPartsInIstanbul(now);
  const reminders: Record<string, unknown>[] = [];
  const prayerTypes = [
    ["sabah", "Sabah", "Imsak"],
    ["ogle", "Öğle", "Ogle"],
    ["ikindi", "İkindi", "Ikindi"],
    ["aksam", "Akşam", "Aksam"],
    ["yatsi", "Yatsı", "Yatsi"]
  ];
  for (let offset = 0; offset < 60; offset++) {
    const d = new Date(Date.UTC(start.year, start.month - 1, start.day + offset));
    const record = calculatePrayerRecord(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), subscription.latitude, subscription.longitude);
    for (const [key, name, field] of prayerTypes) {
      const time = String((record as Record<string, string>)[field] || "");
      if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)) continue;
      const prayerAt = new Date(record.date + "T" + time + ":00+03:00");
      const sendAt = new Date(prayerAt.getTime() - 10 * 60 * 1000);
      if (sendAt.getTime() <= now.getTime()) continue;
      reminders.push({
        subscription_id: subscription.id,
        prayer_date: record.date,
        prayer_key: key,
        prayer_name: name,
        prayer_at: prayerAt.toISOString(),
        send_at: sendAt.toISOString()
      });
    }
  }

  const nowIso = now.toISOString();
  const del = new URL(SUPABASE_URL + "/rest/v1/nvo_push_reminders");
  del.searchParams.set("subscription_id", "eq." + subscription.id);
  del.searchParams.set("send_at", "gt." + nowIso);
  del.searchParams.set("status", "in.(pending,failed)");
  await adminRequest(del.toString(), { method: "DELETE" });

  for (let i = 0; i < reminders.length; i += 300) {
    await adminRequest("nvo_push_reminders?on_conflict=subscription_id,prayer_date,prayer_key", {
      method: "POST",
      headers: { "Prefer": "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify(reminders.slice(i, i + 300))
    });
  }
  const patch = new URL(SUPABASE_URL + "/rest/v1/nvo_push_subscriptions");
  patch.searchParams.set("id", "eq." + subscription.id);
  await adminRequest(patch.toString(), {
    method: "PATCH",
    headers: { "Prefer": "return=minimal" },
    body: JSON.stringify({ schedule_refreshed_at: nowIso, updated_at: nowIso })
  });
  return reminders.length;
}

async function registerSubscription(body: Record<string, unknown>) {
  const installationId = body.installationId;
  const subscription = body.subscription as Record<string, unknown> | undefined;
  const keys = subscription?.keys as Record<string, unknown> | undefined;
  const location = body.location as Record<string, unknown> | undefined;
  if (!validInstallationId(installationId)) throw new Error("Kurulum kimliği geçersiz.");
  if (!subscription || !safeEndpoint(subscription.endpoint) ||
      typeof keys?.p256dh !== "string" || typeof keys?.auth !== "string" ||
      keys.p256dh.length < 80 || keys.p256dh.length > 100 ||
      keys.auth.length < 16 || keys.auth.length > 32) {
    throw new Error("Tarayıcı bildirim aboneliği doğrulanamadı.");
  }
  const lat = Number(location?.latitude);
  const lon = Number(location?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    throw new Error("Önce il ve ilçe seçerek konumunu belirlemelisin.");
  }
  const locationName = typeof location?.name === "string" ? location.name.slice(0, 100) : "";
  const rows = await adminRequest("nvo_push_subscriptions?on_conflict=installation_id", {
    method: "POST",
    headers: { "Prefer": "resolution=merge-duplicates,return=representation" },
    body: JSON.stringify({
      installation_id: installationId,
      endpoint: subscription.endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
      location_name: locationName,
      latitude: lat,
      longitude: lon,
      timezone: ISTANBUL_TZ,
      enabled: true,
      schedule_refreshed_at: null,
      updated_at: new Date().toISOString()
    })
  }) as Array<Record<string, unknown>>;
  if (!Array.isArray(rows) || !rows[0]) throw new Error("Bildirim aboneliği kaydedilemedi.");
  const count = await refreshSubscriptionSchedule(rows[0] as {
    id: string; latitude: number; longitude: number; location_name: string
  });
  return { ok: true, scheduled: count };
}

async function refreshStaleSchedules() {
  const cutoff = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString();
  const url = new URL(SUPABASE_URL + "/rest/v1/nvo_push_subscriptions");
  url.searchParams.set("select", "id,latitude,longitude,location_name,schedule_refreshed_at");
  url.searchParams.set("enabled", "eq.true");
  url.searchParams.set("or", "(schedule_refreshed_at.is.null,schedule_refreshed_at.lt." + cutoff + ")");
  url.searchParams.set("limit", "50");
  const rows = await adminRequest(url.toString()) as Array<Record<string, unknown>>;
  let refreshed = 0;
  for (const row of rows || []) {
    try {
      await refreshSubscriptionSchedule(row as {
        id: string; latitude: number; longitude: number; location_name: string
      });
      refreshed++;
    } catch (error) {
      console.error("Namaz vakti hatırlatma takvimi yenilenemedi:", String(error).slice(0, 180));
    }
  }
  return refreshed;
}

async function getVapidConfig() {
  return await loadVapidConfig();
}

async function sendTestNotification(installationId: string) {
  if (!validInstallationId(installationId)) throw new Error("Kurulum kimliği geçersiz.");
  const url = new URL(SUPABASE_URL + "/rest/v1/nvo_push_subscriptions");
  url.searchParams.set("select", "id,endpoint,p256dh,auth,location_name,last_test_at");
  url.searchParams.set("installation_id", "eq." + installationId);
  url.searchParams.set("enabled", "eq.true");
  url.searchParams.set("limit", "1");
  const rows = await adminRequest(url.toString()) as Array<Record<string, unknown>>;
  if (!rows?.length) throw new Error("Aktif bildirim aboneliği bulunamadı.");
  const cutoff = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const updateUrl = new URL(SUPABASE_URL + "/rest/v1/nvo_push_subscriptions");
  updateUrl.searchParams.set("installation_id", "eq." + installationId);
  updateUrl.searchParams.set("enabled", "eq.true");
  updateUrl.searchParams.set("or", "(last_test_at.is.null,last_test_at.lt." + cutoff + ")");
  const updated = await adminRequest(updateUrl.toString(), {
    method: "PATCH",
    headers: { "Prefer": "return=representation" },
    body: JSON.stringify({ last_test_at: new Date().toISOString() })
  }) as Array<Record<string, unknown>>;
  if (!updated?.length) throw new Error("Deneme bildirimi için beş dakika beklemelisin.");
  const config = await getVapidConfig();
  await sendWebPush(rows[0] as { endpoint: string; p256dh: string; auth: string }, {
    title: "Namaz Vakti GEN",
    body: "Deneme bildirimi başarılı. Telefonun ekranı kapalıyken de Web Push almayı destekliyor.",
    url: "/namaz-vakti/",
    tag: "nvo-push-test"
  }, config);
  return { ok: true };
}

async function disableSubscription(installationId: string) {
  if (!validInstallationId(installationId)) throw new Error("Kurulum kimliği geçersiz.");
  const url = new URL(SUPABASE_URL + "/rest/v1/nvo_push_subscriptions");
  url.searchParams.set("installation_id", "eq." + installationId);
  await adminRequest(url.toString(), {
    method: "PATCH",
    body: JSON.stringify({ enabled: false, updated_at: new Date().toISOString() })
  });
  const lookup = new URL(SUPABASE_URL + "/rest/v1/nvo_push_subscriptions");
  lookup.searchParams.set("select", "id");
  lookup.searchParams.set("installation_id", "eq." + installationId);
  lookup.searchParams.set("limit", "1");
  const subscriptions = await adminRequest(lookup.toString()) as Array<{ id: string }>;
  if (subscriptions?.[0]?.id) {
    const del = new URL(SUPABASE_URL + "/rest/v1/nvo_push_reminders");
    del.searchParams.set("subscription_id", "eq." + subscriptions[0].id);
    del.searchParams.set("status", "eq.pending");
    await adminRequest(del.toString(), { method: "DELETE" });
  }
  return { ok: true };
}

async function dispatch(body: Record<string, unknown>, req: Request) {
  const authorization = req.headers.get("authorization") || "";
  const candidate = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const valid = await rpc("nvo_verify_push_cron_token", { p_candidate: candidate });
  if (valid !== true) return json({ error: "Unauthorized" }, 401, APP_ORIGIN);

  const refreshed = await refreshStaleSchedules();
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  // Gönderim penceresi kapanan bekleyen veya yarım kalmış kayıtları sonlandır.
  const expireUrl = new URL(SUPABASE_URL + "/rest/v1/nvo_push_reminders");
  expireUrl.searchParams.set("status", "in.(pending,sending)");
  expireUrl.searchParams.set("send_at", "lt." + new Date(now - 5 * 60 * 1000).toISOString());
  await adminRequest(expireUrl.toString(), {
    method: "PATCH",
    body: JSON.stringify({ status: "expired", last_error: "Gönderim aralığı aşıldı." })
  });

  // Edge Function kesintisi yüzünden yarım kalan ve hâlâ zamanında olan işleri tekrar sıraya al.
  const staleSendingUrl = new URL(SUPABASE_URL + "/rest/v1/nvo_push_reminders");
  staleSendingUrl.searchParams.set("status", "eq.sending");
  staleSendingUrl.searchParams.set("last_attempt_at", "lt." + new Date(now - 3 * 60 * 1000).toISOString());
  staleSendingUrl.searchParams.set("send_at", "gt." + new Date(now - 5 * 60 * 1000).toISOString());
  await adminRequest(staleSendingUrl.toString(), {
    method: "PATCH",
    body: JSON.stringify({ status: "pending", last_error: "Önceki gönderim yarıda kaldı; yeniden denenecek." })
  });

  // Anahtarları kayıtları kilitlemeden önce yükle; Vault hatası işleri 'sending' durumunda bırakmasın.
  const config = await getVapidConfig();
  const due = await rpc("nvo_claim_due_push_reminders", { p_limit: 100 }) as Array<Record<string, unknown>>;
  if (!Array.isArray(due)) throw new Error("Bekleyen bildirimler alınamadı.");
  let sent = 0;
  let failed = 0;
  for (const item of due) {
    try {
      await sendWebPush(item as { endpoint: string; p256dh: string; auth: string }, {
        title: String(item.prayer_name) + " vakti yaklaşıyor",
        body: String(item.prayer_name) + " vaktine 10 dakika kaldı." +
          (item.location_name ? " · " + String(item.location_name) : ""),
        url: "/namaz-vakti/",
        tag: "nvo-prayer-" + String(item.prayer_date) + "-" + String(item.prayer_key)
      }, config!);
      const update = new URL(SUPABASE_URL + "/rest/v1/nvo_push_reminders");
      update.searchParams.set("id", "eq." + String(item.reminder_id));
      await adminRequest(update.toString(), {
        method: "PATCH",
        body: JSON.stringify({ status: "sent", sent_at: new Date().toISOString(), last_error: null })
      });
      sent++;
    } catch (error) {
      const status = error instanceof PushDeliveryError ? error.status : 0;
      if (status === 404 || status === 410) {
        const sub = new URL(SUPABASE_URL + "/rest/v1/nvo_push_subscriptions");
        sub.searchParams.set("id", "eq." + String(item.subscription_id));
        await adminRequest(sub.toString(), { method: "PATCH", body: JSON.stringify({ enabled: false }) });
      }
      const update = new URL(SUPABASE_URL + "/rest/v1/nvo_push_reminders");
      update.searchParams.set("id", "eq." + String(item.reminder_id));
      await adminRequest(update.toString(), {
        method: "PATCH",
        body: JSON.stringify({
          status: "failed",
          last_error: status ? "Push servis hatası: " + status : "Bildirim gönderim hatası."
        })
      });
      failed++;
      console.error("Bir Web Push bildirimi gönderilemedi:", status || "network");
    }
  }
  return json({ ok: true, refreshed, due: due.length, sent, failed }, 200, APP_ORIGIN);
}

Deno.serve(async (req: Request) => {
  const origin = corsOrigin(req);
  if (req.method === "OPTIONS") {
    if (!origin) return new Response(null, { status: 403 });
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin"
      }
    });
  }
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405, origin || "");

  // Tarayıcıdan gelen herkese açık işlemler yalnızca uygulama kaynağından kabul edilir.
  // Sunucudan gelen dispatch ise aşağıda ayrı cron token'ıyla doğrulanır.
  const authorization = req.headers.get("authorization") || "";
  if (!origin && !authorization.startsWith("Bearer ")) {
    return json({ error: "Bu kaynağa izin verilmiyor." }, 403, "");
  }

  let body: Record<string, unknown>;
  try {
    body = await readRequestJson(req, 16 * 1024);
  } catch (error) {
    const guard = error instanceof RequestGuardError ? error : null;
    return json(
      { error: guard ? guard.message : "Geçersiz istek." },
      guard ? guard.status : 400,
      origin || "",
      guard?.retryAfter ? { "Retry-After": String(guard.retryAfter) } : {}
    );
  }

  try {
    const action = String(body.action || "");
    if (action === "dispatch") return await dispatch(body, req);
    if (!origin) return json({ error: "Bu kaynağa izin verilmiyor." }, 403, "");
    if (action === "register") {
      await enforceRateLimit(req, "register");
      return json(await registerSubscription(body), 200, origin);
    }
    if (action === "test") {
      if (!validInstallationId(body.installationId)) throw new Error("Kurulum kimliği geçersiz.");
      await enforceRateLimit(req, "test");
      return json(await sendTestNotification(body.installationId), 200, origin);
    }
    if (action === "remove") {
      if (!validInstallationId(body.installationId)) throw new Error("Kurulum kimliği geçersiz.");
      return json(await disableSubscription(body.installationId), 200, origin);
    }
    return json({ error: "Bilinmeyen işlem." }, 400, origin);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Beklenmeyen sunucu hatası.";
    const guard = error instanceof RequestGuardError ? error : null;
    return json(
      { error: message.slice(0, 220) },
      guard ? guard.status : 400,
      origin || "",
      guard?.retryAfter ? { "Retry-After": String(guard.retryAfter) } : {}
    );
  }
});