import { useEffect, useRef, useState } from "react";
import { Upload, LogOut, Check, Shield, Loader2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const SECTIONS = ["Profile", "Appearance", "Notifications", "Privacy & Security", "Account"];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function SettingsPage({ currentUser }) {
  const { user, updateProfile, uploadAvatar, logout } = useAuth();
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
    soundAlerts: activeUser?.preferences?.soundAlerts ?? false,
    readReceipts: activeUser?.preferences?.readReceipts ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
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
      soundAlerts: activeUser.preferences?.soundAlerts ?? false,
      readReceipts: activeUser.preferences?.readReceipts ?? true,
    });
  }, [activeUser]);

  const toggleSetting = (key) => {
    setToggles((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSectionSelect = (sec) => {
    setActiveSection(sec);
    const id = `settings-sec-${sec.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  return (
    <div className="flex-1 spatial-panel border-0 md:border md:rounded-2xl flex flex-col md:flex-row h-full overflow-hidden transition-colors duration-200">
      <aside className="w-full md:w-60 border-b md:border-b-0 md:border-r border-[var(--border-subtle)] p-3 flex md:flex-col gap-1 overflow-x-auto shrink-0 bg-[var(--bg-elevated)]/40">
        {SECTIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => handleSectionSelect(sec)}
            className={`px-3 py-2 rounded-xl text-xs font-medium text-left whitespace-nowrap transition cursor-pointer ${
              activeSection === sec
                ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] border border-[var(--accent-teal)]/25 font-semibold"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
            }`}
          >
            {sec}
          </button>
        ))}
      </aside>

      <form
        onSubmit={handleSave}
        className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-6"
      >
        <div className="max-w-2xl space-y-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--accent-teal)] font-semibold">
              {activeSection}
            </p>
            <h2 className="font-display text-2xl font-bold mt-1 text-[var(--text-primary)]">
              Profile & Preferences
            </h2>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-[var(--status-unread-soft)] border border-[var(--status-unread)]/50 text-xs text-[var(--text-primary)] flex items-start gap-2.5"
            >
              <span className="font-mono text-[10px] uppercase text-[var(--status-unread)] pt-0.5 shrink-0 font-semibold">
                ERR
              </span>
              <span>{error}</span>
            </div>
          )}

          {/* Profile Card */}
          <section
            id="settings-sec-profile"
            className="p-5 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-5"
          >
            <div className="flex items-center gap-4 pb-5 border-b border-[var(--border-subtle)]">
              <input
                ref={avatarInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
              />
              <div className="w-16 h-16 rounded-2xl bg-[var(--bg-panel)] border border-[var(--border-strong)] overflow-hidden flex items-center justify-center font-display text-lg font-bold text-[var(--text-primary)] shrink-0">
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
                  className="px-3.5 py-2 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-subtle)] hover:border-[var(--accent-teal)] disabled:opacity-60 text-xs font-medium text-[var(--text-primary)] inline-flex items-center gap-2 cursor-pointer transition"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                  {uploadingAvatar ? "Uploading..." : "Upload Photo"}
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
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] focus:outline-none transition"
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
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] focus:outline-none transition"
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
                  className="w-full p-3.5 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-none focus:outline-none transition"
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
                  { id: "away", label: "Away", dot: "bg-amber-400" },
                  { id: "offline", label: "Offline", dot: "bg-[var(--text-muted)]" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPresence(item.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 border transition cursor-pointer ${
                      presence === item.id
                        ? "bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]/50 text-[var(--text-primary)]"
                        : "bg-[var(--bg-panel)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Appearance Theme Picker Card */}
          <section
            id="settings-sec-appearance"
            className="p-5 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
                Appearance
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Choose between Obsidian Dark and Warm Alabaster Light.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  theme === "dark"
                    ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-panel)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="h-12 rounded-lg bg-[#080A0D] border border-white/10 p-2 flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-[#181C24]" />
                    <span className="h-2 w-12 rounded-full bg-[#F3F5F8]/70" />
                  </div>
                  <span className="h-3 w-7 rounded-full bg-[#2DD4BF]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Obsidian Dark
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                      Deep slate canvas
                    </p>
                  </div>
                  {theme === "dark" && <Check className="w-4 h-4 text-[var(--accent-teal)]" />}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  theme === "light"
                    ? "border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-panel)] hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="h-12 rounded-lg bg-[#EEEDE8] border border-slate-900/10 p-2 flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-white border border-slate-900/10" />
                    <span className="h-2 w-12 rounded-full bg-slate-900/70" />
                  </div>
                  <span className="h-3 w-7 rounded-full bg-[#0D9488]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      Warm Alabaster Light
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                      Crisp paper daylight
                    </p>
                  </div>
                  {theme === "light" && <Check className="w-4 h-4 text-[var(--accent-teal)]" />}
                </div>
              </button>
            </div>
          </section>

          {/* Notification Controls Card */}
          <section
            id="settings-sec-notifications"
            className="p-5 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3"
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              Notification Controls
            </p>
            <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-panel)]">
              {[
                {
                  key: "directMessages",
                  label: "Direct Message Alerts",
                  sub: "Notify immediately on incoming private chats",
                },
                {
                  key: "groupInvites",
                  label: "Group Invitations",
                  sub: "Alert when added to a new group room",
                },
                {
                  key: "soundAlerts",
                  label: "Sound Effects",
                  sub: "Play subtle chime for new messages",
                },
                {
                  key: "readReceipts",
                  label: "Read Receipts",
                  sub: "Show double-check ticks when messages are read",
                },
              ].map(({ key, label, sub }) => {
                const enabled = toggles[key];
                return (
                  <div key={key} className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">{label}</p>
                      <p className="text-xs text-[var(--text-secondary)]">{sub}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => toggleSetting(key)}
                      className={`w-10 h-5.5 rounded-full p-0.5 transition cursor-pointer shrink-0 ${
                        enabled ? "bg-[var(--accent-teal)]" : "bg-[var(--bg-hover)] border border-[var(--border-subtle)]"
                      }`}
                    >
                      <span
                        className={`block w-4.5 h-4.5 rounded-full bg-white shadow-xs transition-transform ${
                          enabled ? "translate-x-4.5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Privacy & Security + Account Session */}
          <section
            id="settings-sec-privacy-security"
            className="p-4 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-teal-soft)] text-[var(--accent-teal)] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Standard Secure Session
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Authenticated via HttpOnly JWT cookie and bcrypt-hashed credentials.
              </p>
            </div>
          </section>

          <section
            id="settings-sec-account"
            className="p-4 rounded-2xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
              className="px-3.5 py-2 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-subtle)] hover:border-[var(--status-unread)]/70 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--status-unread)] inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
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
              className="px-5 py-2.5 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] disabled:opacity-60 text-[var(--accent-on-teal)] text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer shadow-xs"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
