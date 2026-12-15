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
    <div className="flex-1 bg-[var(--surface)] flex flex-col md:flex-row h-full overflow-hidden transition-colors duration-200">
      {/* Notebook Section Rail */}
      <aside className="w-full md:w-60 border-b md:border-b-0 md:border-r border-[var(--border)] bg-[var(--surface)] flex md:flex-col divide-x md:divide-x-0 md:divide-y divide-[var(--divider)] overflow-x-auto shrink-0">
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => handleSectionSelect(sec)}
              className={`px-4 py-3 text-xs font-mono uppercase tracking-wider text-left whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? "bg-[var(--elevated)] text-[var(--seal)] font-semibold border-b-2 md:border-b-0 md:border-l-[3px] border-[var(--seal)]"
                  : "text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--hover-surface)]/50"
              }`}
            >
              {sec}
            </button>
          );
        })}
      </aside>

      {/* Main Stationery Preferences Sheet */}
      <form
        onSubmit={handleSave}
        className="flex-1 overflow-y-auto washi-grid p-5 sm:p-8 lg:p-10"
      >
        <div className="max-w-2xl space-y-6">
          <div className="pb-4 border-b border-[var(--border)]">
            <span className="hanko-seal bg-[var(--seal-tint)] inline-block px-2 py-0.5 rounded-sm text-[10px] font-semibold">
              {activeSection}
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-medium mt-2 text-[var(--ink)]">
              Profile &amp; Preferences
            </h2>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-md bg-[var(--seal-tint)] border border-[var(--seal)] text-xs text-[var(--ink)] flex items-start gap-2.5"
            >
              <span className="hanko-seal px-1 py-0.5 text-[9px] shrink-0">ERR</span>
              <span>{error}</span>
            </div>
          )}

          {/* Profile Card */}
          <section
            id="settings-sec-profile"
            className="p-5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-5"
          >
            <div className="flex items-center gap-4 pb-5 border-b border-[var(--divider)]">
              <input
                ref={avatarInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
              />
              <div className="w-16 h-16 rounded-lg bg-[var(--elevated)] border border-[var(--border)] overflow-hidden flex items-center justify-center font-display text-xl font-medium text-[var(--ink)] shrink-0">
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
                  className="px-3.5 py-2 rounded-md bg-[var(--elevated)] border border-[var(--border)] hover:border-[var(--seal)] disabled:opacity-60 text-xs font-medium text-[var(--ink)] inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--seal)]" />
                  {uploadingAvatar ? "Uploading…" : "Upload Photo"}
                </button>
                <p className="font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                  JPG, PNG or WebP • Max 2MB (Cloudinary)
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--ink-muted)] mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--ink-muted)] mb-1.5">
                  Username
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] focus:outline-none transition-colors"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase text-[var(--ink-muted)] mb-1.5">
                  Bio
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a short bio…"
                  className="w-full p-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] resize-none focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <p className="font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                Presence Status
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "online", label: "Online", dot: "bg-[var(--matcha)]" },
                  { id: "away", label: "Away", dot: "bg-[var(--slate-accent)]" },
                  { id: "offline", label: "Offline", dot: "bg-[var(--ink-muted)]" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPresence(item.id)}
                    className={`px-3.5 py-2 rounded-md text-xs font-medium inline-flex items-center gap-2 border transition-colors cursor-pointer ${
                      presence === item.id
                        ? "border-[var(--seal)] bg-[var(--seal-tint)] text-[var(--ink)] font-semibold"
                        : "bg-[var(--elevated)] border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-[1px] ${item.dot}`} />
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Appearance Theme Picker */}
          <section
            id="settings-sec-appearance"
            className="p-5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-3"
          >
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                Paper Stock &amp; Ink
              </p>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Choose between Sumi-Ink Charcoal (Dark) and Washi Cream (Light).
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                  theme === "dark"
                    ? "border-[var(--seal)] bg-[var(--seal-tint)]"
                    : "border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)]"
                }`}
              >
                <div className="h-12 rounded-sm bg-[#141311] border border-[#F4F0E6]/15 p-2 flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-[#23211E]" />
                    <span className="h-2 w-12 bg-[#EFECE6]/75" />
                  </div>
                  <span className="h-3 w-5 rounded-sm bg-[#E05A3F]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--ink)]">
                      Sumi-Ink Charcoal
                    </p>
                    <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                      Warm dark inkwell
                    </p>
                  </div>
                  {theme === "dark" && <Check className="w-4 h-4 text-[var(--seal)]" />}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`p-3.5 rounded-md border text-left transition-colors cursor-pointer ${
                  theme === "light"
                    ? "border-[var(--seal)] bg-[var(--seal-tint)]"
                    : "border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)]"
                }`}
              >
                <div className="h-12 rounded-sm bg-[#F4F0E6] border border-[#1C1917]/15 p-2 flex items-center justify-between mb-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm bg-white border border-[#1C1917]/15" />
                    <span className="h-2 w-12 bg-[#1C1917]/75" />
                  </div>
                  <span className="h-3 w-5 rounded-sm bg-[#C84B31]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-[var(--ink)]">
                      Washi Cream Paper
                    </p>
                    <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                      5mm grid daylight
                    </p>
                  </div>
                  {theme === "light" && <Check className="w-4 h-4 text-[var(--seal)]" />}
                </div>
              </button>
            </div>
          </section>

          {/* Notification Controls */}
          <section
            id="settings-sec-notifications"
            className="p-5 rounded-lg bg-[var(--surface)] border border-[var(--border)] space-y-3"
          >
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
              Notification Controls
            </p>
            <div className="divide-y divide-[var(--divider)] border border-[var(--border)] rounded-md bg-[var(--elevated)]">
              {[
                {
                  key: "directMessages",
                  label: "Direct Message Alerts",
                  sub: "Notify immediately on incoming private notes",
                },
                {
                  key: "groupInvites",
                  label: "Group Invitations",
                  sub: "Alert when added to a workspace group",
                },
                {
                  key: "soundAlerts",
                  label: "Sound Effects",
                  sub: "Play subtle chime for new messages",
                },
                {
                  key: "readReceipts",
                  label: "Read Receipts",
                  sub: "Show vermilion checkmarks when entries are read",
                },
              ].map(({ key, label, sub }) => {
                const enabled = toggles[key];
                return (
                  <div key={key} className="px-4 py-3.5 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[var(--ink)]">{label}</p>
                      <p className="text-xs text-[var(--ink-muted)]">{sub}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      onClick={() => toggleSetting(key)}
                      className={`w-10 h-5 rounded-sm p-0.5 transition-colors cursor-pointer shrink-0 border ${
                        enabled
                          ? "bg-[var(--seal)] border-[var(--seal)]"
                          : "bg-[var(--surface)] border-[var(--border)]"
                      }`}
                    >
                      <span
                        className={`block w-3.5 h-3.5 rounded-[1px] transition-transform ${
                          enabled
                            ? "translate-x-5 bg-[var(--seal-ink)]"
                            : "translate-x-0 bg-[var(--ink-muted)]"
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
            className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex items-center gap-3"
          >
            <div className="w-9 h-9 rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--slate-accent)] flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--ink)]">
                Standard Secure Session
              </p>
              <p className="text-xs text-[var(--ink-muted)]">
                Authenticated via HttpOnly JWT cookie and bcrypt-hashed credentials.
              </p>
            </div>
          </section>

          <section
            id="settings-sec-account"
            className="p-4 rounded-lg bg-[var(--surface)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                Authenticated Account
              </p>
              <p className="text-sm font-medium text-[var(--ink)] truncate mt-0.5">
                {activeUser?.email || "—"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-3.5 py-2 rounded-md bg-[var(--elevated)] border border-[var(--border)] hover:border-[var(--seal)] text-xs font-medium text-[var(--seal)] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </button>
          </section>

          <div className="flex items-center justify-end gap-3 pt-2 pb-4">
            {savedNotice && (
              <span className="font-mono text-xs uppercase text-[var(--matcha)] font-semibold">
                Preferences Saved
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-md bg-[var(--seal)] hover:opacity-90 disabled:opacity-60 text-[var(--seal-ink)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 transition-opacity cursor-pointer"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {saving ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
