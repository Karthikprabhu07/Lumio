export const RENDER_BACKEND_URL = "https://lumio-jvh1.onrender.com";
export const RENDER_API_URL = `${RENDER_BACKEND_URL}/api`;

function getCapacitorBridge() {
  if (typeof window === "undefined") return null;
  return window.Capacitor || null;
}

export function getPlatform() {
  const cap = getCapacitorBridge();
  if (typeof cap?.getPlatform === "function") {
    return cap.getPlatform();
  }
  return "web";
}

export function isNativePlatform() {
  const cap = getCapacitorBridge();
  if (typeof cap?.isNativePlatform === "function") {
    return Boolean(cap.isNativePlatform());
  }
  const platform = getPlatform();
  return platform === "android" || platform === "ios";
}

export const isNative = isNativePlatform();
export const isWeb = !isNative;
export const isAndroid = getPlatform() === "android";
export const isIOS = getPlatform() === "ios";

function ensureApiSuffix(url = "") {
  const normalized = String(url || "").trim().replace(/\/+$/, "");
  if (!normalized) return "";
  return normalized.endsWith("/api") ? normalized : `${normalized}/api`;
}

function stripApiSuffix(url = "") {
  return String(url || "").trim().replace(/\/+$/, "").replace(/\/api$/, "");
}

function isLocalUrl(url = "") {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(String(url).trim());
}

export function resolveApiBaseUrl() {
  const rawApiUrl = import.meta.env.VITE_API_URL;
  const native = isNativePlatform();

  if (native) {
    if (rawApiUrl && /^https?:\/\//i.test(rawApiUrl) && !isLocalUrl(rawApiUrl)) {
      return ensureApiSuffix(rawApiUrl);
    }
    return RENDER_API_URL;
  }

  if (rawApiUrl && String(rawApiUrl).trim()) {
    return ensureApiSuffix(rawApiUrl);
  }

  return RENDER_API_URL;
}

export function resolveSocketUrl() {
  const rawSocketUrl = import.meta.env.VITE_SOCKET_URL;
  const rawApiUrl = import.meta.env.VITE_API_URL;
  const native = isNativePlatform();

  if (native) {
    if (rawSocketUrl && /^https?:\/\//i.test(rawSocketUrl) && !isLocalUrl(rawSocketUrl)) {
      return stripApiSuffix(rawSocketUrl);
    }
    if (rawApiUrl && /^https?:\/\//i.test(rawApiUrl) && !isLocalUrl(rawApiUrl)) {
      return stripApiSuffix(rawApiUrl);
    }
    return RENDER_BACKEND_URL;
  }

  if (rawSocketUrl && String(rawSocketUrl).trim()) {
    return stripApiSuffix(rawSocketUrl);
  }

  if (rawApiUrl && String(rawApiUrl).trim()) {
    return stripApiSuffix(rawApiUrl);
  }

  return RENDER_BACKEND_URL;
}
