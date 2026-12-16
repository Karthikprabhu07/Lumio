import { useEffect, useRef, useState } from "react";
import {
  Upload,
  LogOut,
  Check,
  Shield,
  Loader2,
  Volume2,
  Copy,
  RefreshCw,
  Lock,
  Bell,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { isSoundEnabled, playIncomingChime, setSoundEnabled } from "../utils/soundEngine";
import { hasLocalE2EEKeys } from "../utils/cryptoEngine";
import {
  getNotificationPermission,
  isSystemNotificationsEnabled,
  requestNotificationPermission,
  resolveNotificationPermission,
  setSystemNotificationsEnabled,
  showSystemNotification,
} from "../utils/notificationManager";

const SECTIONS = [
  { id: "Profile", label: "Profile", title: "Profile", targetId: "settings-sec-profile" },
  { id: "Theme", label: "Theme", title: "Appearance", targetId: "settings-sec-appearance" },
  { id: "Alerts", label: "Alerts", title: "Notifications", targetId: "settings-sec-notifications" },
  { id: "Privacy", label: "Privacy", title: "Privacy & Connect Code", targetId: "settings-sec-privacy-connect-code" },
];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function SettingsPage({ currentUser }) {
  const { user, updateProfile, uploadAvatar, regenerateConnectCode, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const activeUser = user || currentUser;
  const avatarInputRef = useRef(null);

  const [activeSection, setActiveSection] = useState("Profile");
  const [displayName, setDisplayName] = useState(activeUser?.name || "");
  const [username, setUsername] = useState(activeUser?.username || "");
  const [bio, setBio] = useState(activeUser?.bio || "");
  const [presence, setPresence] = useState(activeUser?.presence || "online");
  const [toggles, setToggles] = useState({
    directMessages: activeUser?.preferences?.directMessages ?? true,
    groupInvites: activeUser?.preferences?.groupInvites ?? true,
    soundAlerts: isSoundEnabled(),
    readReceipts: activeUser?.preferences?.readReceipts ?? true,
  });
  const [systemNotifEnabled, setSystemNotifEnabled] = useState(() =>
    isSystemNotificationsEnabled()
  );
  const [notifPermission, setNotifPermission] = useState(() =>
    getNotificationPermission()
  );
  const [notifHint, setNotifHint] = useState("");
  const [testingNotif, setTestingNotif] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [regeneratingCode, setRegeneratingCode] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeUser) return;
    setDisplayName(activeUser.name || "");
    setUsername(activeUser.username || "");
    setBio(activeUser.bio || "");
    setPresence(activeUser.presence || "online");
    setToggles({
      directMessages: activeUser.preferences?.directMessages ?? true,
      groupInvites: activeUser.preferences?.groupInvites ?? true,
      soundAlerts: isSoundEnabled(),
      readReceipts: activeUser.preferences?.readReceipts ?? true,
    });
  }, [activeUser]);

  useEffect(() => {
    let active = true;
    resolveNotificationPermission().then((perm) => {
      if (active) setNotifPermission(perm);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleSetting = (key) => {
    setToggles((prev) => {
      const nextValue = !prev[key];
      if (key === "soundAlerts") {
        setSoundEnabled(nextValue);
      }
      return { ...prev, [key]: nextValue };
    });
  };

  const handleToggleSystemNotifications = async () => {
    setError("");
    setNotifHint("");

    if (systemNotifEnabled) {
      setSystemNotificationsEnabled(false);
      setSystemNotifEnabled(false);
      return;
    }

    setSystemNotificationsEnabled(true);
    setSystemNotifEnabled(true);

    const permission = await requestNotificationPermission();
    setNotifPermission(permission);

    if (permission === "denied") {
      setNotifHint(
        "Blocked in browser/device settings — in-app Quartz banner & chime alerts remain active."
      );
    } else if (permission === "unsupported" || permission === "in-app") {
      setNotifHint(
        "OS push unavailable in this view — in-app Quartz banner & chime alerts are active."
      );
    }
  };

  const handleSendTestNotification = async () => {
    setError("");
    setNotifHint("");
    setTestingNotif(true);
    try {
      setSystemNotificationsEnabled(true);
      setSystemNotifEnabled(true);
      const permission = await requestNotificationPermission();
      setNotifPermission(permission);

      if (permission === "denied") {
        setNotifHint(
          "Permission blocked in OS/browser settings — enable notifications for Lumio in system settings."
        );
        return;
      }

      const delivered = await showSystemNotification({
        title: "Lumio",
        body: "Test notification • Delivery is active on this device.",
        conversationId: "",
        bypassEnabledCheck: true,
      });

      if (delivered) {
        setNotifHint("Test notification sent — check your status bar or notification tray.");
      } else {
        setNotifHint(
          "OS notification prompt requires browser permission or native device support."
        );
      }
    } finally {
      setTestingNotif(false);
    }
  };

  const handleSectionSelect = (sec) => {
    setActiveSection(sec.id);
    document.getElementById(sec.targetId)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError("");
    setSavedNotice(false);
    setSaving(true);

    try {
      await updateProfile({
        name: displayName,
        username,
        bio,
        presence,
        preferences: toggles,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setError(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate("/auth", { replace: true });
  };

  const handleAvatarSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");
    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setError("Avatar must be a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_AVATAR_BYTES) {
      setError("Avatar image cannot exceed 2 MB.");
      return;
    }

    setUploadingAvatar(true);
    try {
      await uploadAvatar(file);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setError(err.message || "Failed to upload avatar");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleCopyConnectCode = async () => {
    if (!activeUser?.connectCode) return;
    try {
      await navigator.clipboard.writeText(activeUser.connectCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleRegenerateCode = async () => {
    setError("");
    setRegeneratingCode(true);
    try {
      await regenerateConnectCode();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } catch (err) {
      setError(err.message || "Failed to regenerate connect code");
    } finally {
      setRegeneratingCode(false);
    }
  };

  const e2eeActive = hasLocalE2EEKeys(activeUser?.id);
  const currentSectionMeta = SECTIONS.find((s) => s.id === activeSection) || SECTIONS[0];

  return (
    <div className="flex-1 quartz-panel md:rounded-xl md:quartz-chamfer border-0 md:border flex flex-col md:flex-row h-full w-full max-w-full overflow-hidden transition-colors duration-200">
      <aside className="w-full md:w-60 border-b md:border-b-0 md:border-r border-[var(--bevel-bottom)] px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2.5 md:p-3 bg-[var(--elevated)]/45 shrink-0">
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl w-full bg-[var(--panel-solid)] border border-[var(--bevel-bottom)] md:border-0 md:bg-transparent md:p-0 md:flex md:flex-col md:gap-1">
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => handleSectionSelect(sec)}
              className={`min-h-[38px] md:min-h-0 px-2 md:px-3 py-2 rounded-lg text-xs font-medium text-center md:text-left truncate transition cursor-pointer border-t border-l border-r border-b ${
                activeSection === sec.id
                  ? "quartz-facet bg-[var(--hover-surface)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] text-[var(--text-primary)] font-semibold"
                  : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>
      </aside>

      <form
        onSubmit={handleSave}
        className="flex-1 w-full max-w-full overflow-y-auto overflow-x-hidden px-3 py-4 sm:p-8 lg:p-10 pb-28 md:pb-10 space-y-6"
      >
        <div className="max-w-2xl space-y-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)] font-medium">
              {currentSectionMeta.title}
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold mt-1 text-[var(--text-primary)] tracking-tight">
              Settings &amp; Preferences
            </h2>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[var(--status-danger-soft)] border border-[var(--status-danger)]/50 text-xs text-[var(--text-primary)] flex items-start gap-2.5"
            >
              <span className="font-mono text-[10px] uppercase text-[var(--status-danger)] pt-0.5 shrink-0 font-semibold">
                ERR
              </span>
              <span>{error}</span>
            </div>
          )}

          {/* Profile */}
          <section
            id="settings-sec-profile"
            className="p-4 sm:p-5 rounded-xl bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] space-y-5"
          >
            <div className="flex items-center gap-4 pb-5 border-b border-[var(--bevel-bottom)]">
              <input
                ref={avatarInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
              />
              <div className="w-16 h-16 rounded-full bg-[var(--panel-solid)] border border-[var(--bevel-top)] overflow-hidden flex items-center justify-center font-mono text-lg font-semibold text-[var(--text-primary)] shrink-0">
                {activeUser?.avatar?.url ? (
                  <img
                    src={activeUser.avatar.url}
                    alt={activeUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  activeUser?.initials || "U"
                )}
              </div>
              <div className="space-y-1.5">
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[var(--panel-solid)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] disabled:opacity-60 text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-2 cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                  <span>{uploadingAvatar ? "Uploading..." : "Upload Photo"}</span>
                </button>
                <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                  JPG, PNG or WebP • Max 2MB (Cloudinary)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3.5 rounded-lg bg-[var(--panel-solid)] border border-[var(--bevel-bottom)] focus:border-[var(--bevel-top)] text-base sm:text-sm text-[var(--text-primary)] focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-11 sm:h-10 px-3.5 rounded-lg bg-[var(--panel-solid)] border border-[var(--bevel-bottom)] focus:border-[var(--bevel-top)] text-base sm:text-sm text-[var(--text-primary)] focus:outline-none transition"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1.5">
                  Bio
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a short bio..."
                  className="w-full p-3.5 rounded-lg bg-[var(--panel-solid)] border border-[var(--bevel-bottom)] focus:border-[var(--bevel-top)] text-base sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none focus:outline-none transition"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                Presence Status
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "online", label: "Online", dot: "bg-[var(--status-online)]" },
                  { id: "away", label: "Away", dot: "bg-[var(--text-secondary)]" },
                  { id: "offline", label: "Offline", dot: "bg-[var(--text-muted)]" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPresence(item.id)}
                    className={`min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 border-t border-l border-r border-b transition cursor-pointer ${
                      presence === item.id
                        ? "quartz-facet bg-[var(--hover-surface)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] text-[var(--text-primary)]"
                        : "bg-[var(--panel-solid)] border-[var(--bevel-bottom)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Appearance Theme Picker */}
          <section
            id="settings-sec-appearance"
            className="p-4 sm:p-5 rounded-xl bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] space-y-3"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Appearance
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Choose between Monolithic Black Quartz and Frosted Alabaster Quartz.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`p-3.5 rounded-lg border-t border-l border-r border-b text-left transition cursor-pointer ${
                  theme === "dark"
                    ? "quartz-facet bg-[var(--hover-surface)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)]"
                    : "border-[var(--bevel-bottom)] bg-[var(--panel-solid)] hover:bg-[var(--hover-surface)]"
                }`}
              >
                <div className="h-12 rounded-md bg-[#060709] border border-white/15 p-2 flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-[#181B21] border border-white/10" />
                    <span className="h-2 w-12 rounded-full bg-[#9CA3AF]/70" />
                  </div>
                  <span className="h-3 w-7 rounded-sm bg-[#F4F5F7]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Black Quartz (Dark)
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                      Smoked obsidian glass
                    </p>
                  </div>
                  {theme === "dark" && <Check className="w-4 h-4 text-[var(--text-primary)]" />}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`p-3.5 rounded-lg border-t border-l border-r border-b text-left transition cursor-pointer ${
                  theme === "light"
                    ? "quartz-facet bg-[var(--hover-surface)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)]"
                    : "border-[var(--bevel-bottom)] bg-[var(--panel-solid)] hover:bg-[var(--hover-surface)]"
                }`}
              >
                <div className="h-12 rounded-md bg-[#ECEEF2] border border-slate-900/15 p-2 flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-white border border-slate-900/15" />
                    <span className="h-2 w-12 rounded-full bg-[#4B5563]/65" />
                  </div>
                  <span className="h-3 w-7 rounded-sm bg-[#0B0D12]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Alabaster Quartz (Light)
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                      Frosted daylight stone
                    </p>
                  </div>
                  {theme === "light" && <Check className="w-4 h-4 text-[var(--text-primary)]" />}
                </div>
              </button>
            </div>
          </section>

          {/* Notifications */}
          <section
            id="settings-sec-notifications"
            className="p-4 sm:p-5 rounded-xl bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Notifications
              </p>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <Bell className="w-3 h-3" />
                <span>
                  {notifPermission === "granted"
                    ? "Permission granted"
                    : notifPermission === "denied"
                      ? "Blocked in browser site settings"
                      : notifPermission === "native" || notifPermission === "in-app"
                        ? "In-app & device alerts active"
                        : notifPermission === "unsupported"
                          ? "In-app alerts active"
                          : "Click toggle to allow OS alerts"}
                </span>
              </span>
            </div>

            <div className="divide-y divide-[var(--bevel-bottom)] border border-[var(--bevel-bottom)] rounded-lg bg-[var(--panel-solid)] overflow-hidden">
              <div className="flex items-center justify-between gap-3 w-full py-3.5 px-3.5 sm:px-4">
                <div className="flex-1 min-w-0 pr-2">
                  <p className="text-sm font-medium text-[var(--text-primary)]">
                    System / Push Notifications
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Show OS notifications + in-app Quartz alerts for incoming messages.
                  </p>
                  {(notifHint || (systemNotifEnabled && notifPermission === "denied")) && (
                    <p className="text-[11px] font-mono text-[var(--text-muted)] mt-1 break-words">
                      {notifHint ||
                        "Blocked in browser site settings — in-app Quartz banner & chime alerts remain active."}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={systemNotifEnabled}
                  aria-label="System / Push Notifications"
                  onClick={handleToggleSystemNotifications}
                  className={`w-11 h-6 rounded-full p-0.5 transition cursor-pointer shrink-0 ${
                    systemNotifEnabled
                      ? "bg-[var(--action-bg)] border border-[var(--action-bg)]"
                      : "bg-[var(--hover-surface)] border border-[var(--bevel-top)]"
                  }`}
                >
                  <span
                    className={`block w-4.5 h-4.5 rounded-full transition-transform ${
                      systemNotifEnabled
                        ? "translate-x-5 bg-[var(--action-ink)]"
                        : "translate-x-0 bg-[var(--text-secondary)]"
                    }`}
                  />
                </button>
              </div>

              {[
                {
                  key: "soundAlerts",
                  label: "Notification Sound (Quartz Chime)",
                  sub: "Play subtle two-note quartz chime for incoming messages",
                },
                {
                  key: "directMessages",
                  label: "Direct Message Alerts",
                  sub: "Notify immediately on incoming private chats",
                },
                {
                  key: "groupInvites",
                  label: "Group Invitations",
                  sub: "Alert when added to a new group chat",
                },
                {
                  key: "readReceipts",
                  label: "Read Receipts",
                  sub: "Show read checkmarks when messages are viewed",
                },
              ].map(({ key, label, sub }) => {
                const enabled = toggles[key];
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-3 w-full py-3.5 px-3.5 sm:px-4"
                  >
                    <div className="flex-1 min-w-0 pr-2">
                      <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{sub}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={label}
                      onClick={() => toggleSetting(key)}
                      className={`w-11 h-6 rounded-full p-0.5 transition cursor-pointer shrink-0 ${
                        enabled
                          ? "bg-[var(--action-bg)] border border-[var(--action-bg)]"
                          : "bg-[var(--hover-surface)] border border-[var(--bevel-top)]"
                      }`}
                    >
                      <span
                        className={`block w-4.5 h-4.5 rounded-full transition-transform ${
                          enabled
                            ? "translate-x-5 bg-[var(--action-ink)]"
                            : "translate-x-0 bg-[var(--text-secondary)]"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full mt-3">
              <button
                type="button"
                onClick={() => playIncomingChime({ force: true })}
                className="w-full text-xs font-medium py-2.5 px-3 rounded-xl truncate bg-[var(--panel-solid)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-[var(--text-primary)] inline-flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Volume2 className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                <span className="truncate">Test Chime</span>
              </button>
              <button
                type="button"
                onClick={handleSendTestNotification}
                disabled={testingNotif}
                className="w-full text-xs font-medium py-2.5 px-3 rounded-xl truncate bg-[var(--panel-solid)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] disabled:opacity-60 text-[var(--text-primary)] inline-flex items-center justify-center gap-2 cursor-pointer transition"
              >
                <Bell className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                <span className="truncate">
                  {testingNotif ? "Sending..." : "Send Test Notification"}
                </span>
              </button>
            </div>
          </section>

          {/* Privacy & Connect Code */}
          <section
            id="settings-sec-privacy-connect-code"
            className="p-4 sm:p-5 rounded-xl bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] space-y-4"
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[var(--panel-solid)] border border-[var(--bevel-top)] text-[var(--text-primary)] flex items-center justify-center shrink-0">
                  <Shield className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                    Privacy &amp; Connect Code
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Invite-only messaging with device ECDH P-256 + AES-GCM keys.
                  </p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-mono text-[10px] uppercase tracking-wider ${
                  e2eeActive
                    ? "border-[var(--status-online)]/40 bg-[var(--status-online)]/10 text-[var(--status-online)]"
                    : "border-[var(--bevel-top)] bg-[var(--panel-solid)] text-[var(--text-secondary)]"
                }`}
              >
                <Lock className="w-3 h-3" />
                <span>{e2eeActive ? "Active on this device" : "Key pending"}</span>
              </span>
            </div>

            <div className="p-3.5 rounded-lg bg-[var(--panel-solid)] border border-[var(--bevel-bottom)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                  Your Connect Code
                </p>
                <p className="font-mono text-base font-semibold tracking-widest text-[var(--text-primary)] mt-1 truncate">
                  {activeUser?.connectCode || "—"}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyConnectCode}
                  disabled={!activeUser?.connectCode}
                  className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] disabled:opacity-45 text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  {copiedCode ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[var(--status-online)]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleRegenerateCode}
                  disabled={regeneratingCode}
                  className="min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] disabled:opacity-45 text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[var(--text-secondary)] ${
                      regeneratingCode ? "animate-spin" : ""
                    }`}
                  />
                  <span>{regeneratingCode ? "Regenerating..." : "Regenerate Code"}</span>
                </button>
              </div>
            </div>
          </section>

          <section
            id="settings-sec-account"
            className="p-4 rounded-xl bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Authenticated Account
              </p>
              <p className="text-sm font-medium text-[var(--text-primary)] truncate mt-0.5">
                {activeUser?.email || "—"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] sm:min-h-0 px-3.5 py-2 rounded-lg bg-[var(--panel-solid)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:border-[var(--status-danger)]/70 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--status-danger)] inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 pb-4">
            {savedNotice && (
              <span className="font-mono text-xs uppercase text-[var(--status-online)]">
                Preferences Saved
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] sm:min-h-0 px-5 py-2.5 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] disabled:opacity-60 text-[var(--action-ink)] text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? "Saving..." : "Save Changes"}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
