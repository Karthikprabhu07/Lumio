const DESKTOP_NOTIFICATIONS_KEY = "lumio_desktop_notifications";

function isNativeCapacitor() {
  return typeof window !== "undefined" && Boolean(window.Capacitor?.isNativePlatform?.());
}

function getCapacitorLocalNotifications() {
  if (typeof window === "undefined") return null;
  return window.Capacitor?.Plugins?.LocalNotifications || null;
}

export function isNotificationSupported() {
  if (typeof window === "undefined") return false;
  return "Notification" in window || Boolean(getCapacitorLocalNotifications());
}

export function getNotificationPermission() {
  if (typeof window === "undefined") return "unsupported";
  if (isNativeCapacitor()) {
    return getCapacitorLocalNotifications() ? "native" : "in-app";
  }
  if (!("Notification" in window)) return "unsupported";
  return window.Notification.permission;
}

export async function resolveNotificationPermission() {
  if (typeof window === "undefined") return "unsupported";

  const localNotifs = getCapacitorLocalNotifications();
  if (isNativeCapacitor()) {
    if (!localNotifs?.checkPermissions) return "in-app";
    try {
      const res = await localNotifs.checkPermissions();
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

export async function requestNotificationPermission() {
  if (typeof window === "undefined") return "unsupported";

  const localNotifs = getCapacitorLocalNotifications();
  if (isNativeCapacitor()) {
    if (!localNotifs?.requestPermissions) return "in-app";
    try {
      const current = await localNotifs.checkPermissions?.();
      if (current?.display === "granted") return "granted";
      const result = await localNotifs.requestPermissions();
      if (result?.display === "granted") return "granted";
      if (result?.display === "denied") return "denied";
      return "default";
    } catch {
      return "in-app";
    }
  }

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

export function subscribeNotificationClicks(onSelect) {
  const localNotifs = getCapacitorLocalNotifications();
  if (!isNativeCapacitor() || !localNotifs?.addListener) {
    return () => {};
  }

  let handle = null;
  Promise.resolve(
    localNotifs.addListener("localNotificationActionPerformed", (event) => {
      const cid = event?.notification?.extra?.conversationId;
      if (cid && typeof onSelect === "function") {
        onSelect(String(cid));
      }
    })
  )
    .then((h) => {
      handle = h;
    })
    .catch(() => {});

  return () => {
    if (handle?.remove) {
      Promise.resolve(handle.remove()).catch(() => {});
    }
  };
}

export async function showSystemNotification({ title, body, conversationId, onSelect }) {
  if (!isSystemNotificationsEnabled()) return false;
  if (typeof window === "undefined") return false;

  const safeTitle = String(title || "New message");
  const safeBody = String(body || "Sent a message");
  const safeConvId = conversationId ? String(conversationId) : "";
  const tag = safeConvId ? `lumio-${safeConvId}` : "lumio-message";

  const localNotifs = getCapacitorLocalNotifications();
  if (isNativeCapacitor() && localNotifs?.schedule) {
    try {
      const perm = await localNotifs.checkPermissions?.();
      if (!perm || perm.display === "granted") {
        await localNotifs.schedule({
          notifications: [
            {
              id: (Date.now() % 2147483647) || 1,
              title: safeTitle,
              body: safeBody,
              schedule: { at: new Date(Date.now() + 100) },
              extra: { conversationId: safeConvId },
            },
          ],
        });
        return true;
      }
    } catch {
      // Fall through cleanly
    }
  }

  if (
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    "Notification" in window &&
    window.Notification.permission === "granted"
  ) {
    try {
      const registration = await navigator.serviceWorker.getRegistration();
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
      // Mobile browsers throw Illegal constructor on new Notification()
      return false;
    }
  }

  return false;
}
