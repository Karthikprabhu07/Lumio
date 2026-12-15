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

export function resolveApiBaseUrl() {
  if (isNativePlatform()) {
    const envApi = import.meta.env.VITE_API_URL;
    if (envApi && /^https?:\/\//i.test(envApi) && !/localhost|127\.0\.0\.1/i.test(envApi)) {
      return envApi.replace(/\/+$/, "");
    }
    return RENDER_API_URL;
  }

  const rawApiUrl = import.meta.env.VITE_API_URL;
  return rawApiUrl ? rawApiUrl.replace(/\/+$/, "") : "";
}

export function resolveSocketUrl() {
  if (isNativePlatform()) {
    const envSocket = import.meta.env.VITE_SOCKET_URL;
    if (envSocket && /^https?:\/\//i.test(envSocket) && !/localhost|127\.0\.0\.1/i.test(envSocket)) {
      return envSocket.replace(/\/+$/, "");
    }
    return RENDER_BACKEND_URL;
  }

  const rawSocketUrl = import.meta.env.VITE_SOCKET_URL;
  if (rawSocketUrl) {
    return rawSocketUrl.replace(/\/+$/, "");
  }

  const rawApiUrl = import.meta.env.VITE_API_URL;
  if (rawApiUrl) {
    return rawApiUrl.replace(/\/+$/, "").replace(/\/api$/, "");
  }

  return "";
}
