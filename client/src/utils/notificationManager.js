import { Capacitor } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";

const DESKTOP_NOTIFICATIONS_KEY = "lumio_desktop_notifications";
const ANDROID_CHANNEL_ID = "lumio_messages";

let channelReadyPromise = null;
let swRegistrationPromise = null;

function isNativeCapacitor() {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function isNotificationSupported() {
  if (typeof window === "undefined") return false;
  return isNativeCapacitor() || "Notification" in window || "serviceWorker" in navigator;
}

export function isSystemNotificationsEnabled() {
  try {
    const raw = localStorage.getItem(DESKTOP_NOTIFICATIONS_KEY);
    if (raw === null) return true;
    return raw !== "false";
  } catch {
    return true;
  }
}

export function setSystemNotificationsEnabled(enabled) {
  try {
    localStorage.setItem(DESKTOP_NOTIFICATIONS_KEY, enabled ? "true" : "false");
  } catch {
    // Ignore storage restriction errors
  }
}

export async function ensureNotificationChannel() {
  if (!isNativeCapacitor()) return;
  if (!channelReadyPromise) {
    channelReadyPromise = LocalNotifications.createChannel({
      id: ANDROID_CHANNEL_ID,
      name: "Messages",
      description: "Incoming encrypted messages",
      importance: 5,
      visibility: 1,
      // Omit custom sound name so Android uses the default system notification tone
      vibration: true,
    }).catch((err) => {
      channelReadyPromise = null;
      throw err;
    });
  }
  try {
    await channelReadyPromise;
  } catch {
    // Ignore if platform doesn't support notification channels (e.g. iOS)
  }
}

export async function registerNotificationServiceWorker() {
  if (isNativeCapacitor()) return null;
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return null;

  if (!swRegistrationPromise) {
    swRegistrationPromise = navigator.serviceWorker
      .register("/sw.js")
      .catch(() => {
        swRegistrationPromise = null;
        return null;
      });
  }
  return swRegistrationPromise;
}

export function getNotificationPermission() {
  if (typeof window === "undefined") return "unsupported";
  if (isNativeCapacitor()) return "native";
  if (!("Notification" in window)) return "unsupported";
  return window.Notification.permission;
}

export async function resolveNotificationPermission() {
  if (typeof window === "undefined") return "unsupported";

  if (isNativeCapacitor()) {
    try {
      const res = await LocalNotifications.checkPermissions();
      if (res?.display === "granted") return "granted";
      if (res?.display === "denied") return "denied";
      return "default";
    } catch {
      return "in-app";
    }
  }

  if (!("Notification" in window)) return "unsupported";
  return window.Notification.permission;
}

export async function requestNotificationPermission() {
  if (typeof window === "undefined") return "unsupported";

  if (isNativeCapacitor()) {
    try {
      await ensureNotificationChannel();
      const current = await LocalNotifications.checkPermissions();
      if (current?.display === "granted") return "granted";
      const result = await LocalNotifications.requestPermissions();
      if (result?.display === "granted") return "granted";
      if (result?.display === "denied") return "denied";
      return "default";
    } catch {
      return "in-app";
    }
  }

  await registerNotificationServiceWorker();

  if (!("Notification" in window)) return "unsupported";

  try {
    const current = window.Notification.permission;
    if (current === "granted" || current === "denied") {
      return current;
    }
    const result = await window.Notification.requestPermission();
    return result || window.Notification.permission || "default";
  } catch {
    return window.Notification?.permission || "unsupported";
  }
}

export async function initializeNotifications() {
  if (typeof window === "undefined") return "unsupported";

  if (isNativeCapacitor()) {
    await ensureNotificationChannel();
    if (!isSystemNotificationsEnabled()) {
      return resolveNotificationPermission();
    }
    return requestNotificationPermission();
  }

  await registerNotificationServiceWorker();

  if (
    isSystemNotificationsEnabled() &&
    "Notification" in window &&
    window.Notification.permission === "default"
  ) {
    try {
      return await window.Notification.requestPermission();
    } catch {
      return window.Notification.permission || "default";
    }
  }

  return resolveNotificationPermission();
}

export function subscribeNotificationClicks(onSelect) {
  let nativeHandle = null;

  if (isNativeCapacitor()) {
    Promise.resolve(
      LocalNotifications.addListener("localNotificationActionPerformed", (event) => {
        const cid = event?.notification?.extra?.conversationId;
        if (cid && typeof onSelect === "function") {
          onSelect(String(cid));
        }
      })
    )
      .then((handle) => {
        nativeHandle = handle;
      })
      .catch(() => {});
  }

  const handleSwMessage = (event) => {
    if (
      event?.data?.type === "LUMIO_OPEN_CONVERSATION" &&
      event.data.conversationId &&
      typeof onSelect === "function"
    ) {
      onSelect(String(event.data.conversationId));
    }
  };

  if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("message", handleSwMessage);
  }

  return () => {
    if (nativeHandle?.remove) {
      Promise.resolve(nativeHandle.remove()).catch(() => {});
    }
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.removeEventListener("message", handleSwMessage);
    }
  };
}

export async function showSystemNotification({
  title,
  body,
  conversationId,
  onSelect,
  bypassEnabledCheck = false,
}) {
  if (!bypassEnabledCheck && !isSystemNotificationsEnabled()) return false;
  if (typeof window === "undefined") return false;

  const safeTitle = String(title || "New message");
  const safeBody = String(body || "Sent a message");
  const safeConvId = conversationId ? String(conversationId) : "";
  const tag = safeConvId ? `lumio-${safeConvId}` : "lumio-message";

  if (isNativeCapacitor()) {
    try {
      await ensureNotificationChannel();
      const perm = await LocalNotifications.checkPermissions();
      if (perm?.display !== "granted") {
        return false;
      }

      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483647) || 1,
            title: safeTitle,
            body: safeBody,
            channelId: ANDROID_CHANNEL_ID,
            autoCancel: true,
            foreground: true,
            // Avoid opening Android exact-alarm Settings screen for instant chat alerts
            isExactNotification: false,
            extra: { conversationId: safeConvId },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  if (
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    "Notification" in window &&
    window.Notification.permission === "granted"
  ) {
    try {
      const registration =
        (await navigator.serviceWorker.getRegistration()) ||
        (await registerNotificationServiceWorker());
      if (registration && typeof registration.showNotification === "function") {
        await registration.showNotification(safeTitle, {
          body: safeBody,
          icon: "/lumio-icon.png",
          badge: "/lumio-icon.png",
          tag,
          renotify: true,
          data: { conversationId: safeConvId },
        });
        return true;
      }
    } catch {
      // Fall through to Desktop Notification API
    }
  }

  if ("Notification" in window && window.Notification.permission === "granted") {
    try {
      const notification = new window.Notification(safeTitle, {
        body: safeBody,
        icon: "/lumio-icon.png",
        tag,
        silent: true,
      });

      notification.onclick = () => {
        try {
          window.focus?.();
          notification.close?.();
        } catch {
          // Ignore focus errors
        }
        if (safeConvId && typeof onSelect === "function") {
          onSelect(safeConvId);
        }
      };

      return true;
    } catch {
      // Android Chrome throws Illegal constructor on direct new Notification()
      return false;
    }
  }

  return false;
}
