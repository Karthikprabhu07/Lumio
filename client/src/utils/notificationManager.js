const DESKTOP_NOTIF_KEY = "lumio_desktop_notifications";

export function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";
  try {
    return window.Notification.permission || "default";
  } catch {
    return "unsupported";
  }
}

export function isSystemNotificationsEnabled() {
  if (!isNotificationSupported()) return false;
  try {
    const raw = localStorage.getItem(DESKTOP_NOTIF_KEY);
    if (raw === "false") return false;
    if (raw === "true") return getNotificationPermission() === "granted";
    return getNotificationPermission() === "granted";
  } catch {
    return false;
  }
}

export function setSystemNotificationsEnabled(enabled) {
  const next = Boolean(enabled);
  try {
    localStorage.setItem(DESKTOP_NOTIF_KEY, String(next));
  } catch {
    // Ignore storage unavailability
  }
  return next;
}

export async function requestNotificationPermission() {
  if (!isNotificationSupported()) return "unsupported";

  const current = getNotificationPermission();
  if (current === "granted") {
    setSystemNotificationsEnabled(true);
    return "granted";
  }
  if (current === "denied") {
    setSystemNotificationsEnabled(false);
    return "denied";
  }

  try {
    const result = await window.Notification.requestPermission();
    setSystemNotificationsEnabled(result === "granted");
    return result;
  } catch {
    return getNotificationPermission();
  }
}

export function showSystemNotification({ title, body, conversationId, onSelect }) {
  if (!isNotificationSupported()) return null;
  if (getNotificationPermission() !== "granted") return null;
  if (!isSystemNotificationsEnabled()) return null;

  try {
    const notification = new window.Notification(title || "Lumio", {
      body: body || "New message",
      tag: conversationId ? `lumio-conv-${conversationId}` : undefined,
      icon: "/icon.svg",
      silent: true,
    });

    notification.onclick = () => {
      try {
        window.focus?.();
        notification.close?.();
        onSelect?.(conversationId);
      } catch {
        // Ignore window focus restriction
      }
    };

    setTimeout(() => {
      try {
        notification.close?.();
      } catch {
        // Ignore already-closed notification
      }
    }, 6000);

    return notification;
  } catch {
    // Gracefully skip in WebViews where Notification constructor is unsupported
    return null;
  }
}
