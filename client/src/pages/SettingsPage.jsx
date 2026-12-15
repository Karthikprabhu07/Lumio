import { useEffect, useRef, useState } from "react";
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
    <div className="flex-1 bg-[var(--sheet)] flex flex-col md:flex-row h-full overflow-hidden">
      {/* Ruled Left Navigation Rail */}
      <aside className="w-full md:w-64 border-b md:border-b-0 md:border-r border-[var(--rule)] bg-[var(--paper)] flex md:flex-col divide-x md:divide-x-0 md:divide-y divide-[var(--rule)] overflow-x-auto shrink-0">
        <div className="hidden md:block px-4 py-3">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
            LEDGER SETTINGS
          </p>
        </div>
        {SECTIONS.map((sec) => {
          const isActive = activeSection === sec;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => handleSectionSelect(sec)}
              className={`px-4 py-3 text-left font-mono text-[11px] uppercase tracking-[0.08em] whitespace-nowrap cursor-pointer transition-colors ${
                isActive
                  ? "bg-[var(--sheet)] text-[var(--ink)] font-semibold border-b-2 md:border-b-0 md:border-l-[3px] border-[var(--signal)]"
                  : "text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--sheet)]/60"
              }`}
            >
              {sec}
            </button>
          );
        })}
      </aside>

      {/* Main Preferences Form Sheet */}
      <form
        onSubmit={handleSave}
        className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10"
      >
        <div className="max-w-2xl space-y-8">
          <div className="pb-4 border-b border-[var(--rule)]">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] font-medium">
              {activeSection}
            </p>
            <h2 className="font-serif-ledger text-3xl sm:text-[32px] leading-tight text-[var(--ink)] mt-1">
              Profile &amp; Preferences
            </h2>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 border border-[var(--signal)] rounded-[2px] bg-[var(--paper)] font-mono text-[11px] text-[var(--ink)] flex items-start gap-2"
            >
              <span className="text-[var(--signal)] font-semibold shrink-0">ERR</span>
              <span>{error}</span>
            </div>
          )}

          {/* Profile Section */}
          <section id="settings-sec-profile" className="space-y-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              IDENTITY &amp; PRESENCE
            </p>

            <div className="flex items-center gap-4 pb-5 border-b border-[var(--rule)]">
              <input
                ref={avatarInputRef}
                type="file"
                className="hidden"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleAvatarSelected}
              />
              <div className="w-16 h-16 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] overflow-hidden flex items-center justify-center font-serif-ledger text-xl font-medium text-[var(--ink)] shrink-0">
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
                  className="px-3.5 py-1.5 rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper)] hover:bg-[var(--ink)] hover:text-[var(--paper)] disabled:opacity-50 font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer transition-colors"
                >
                  {uploadingAvatar ? "UPLOADING…" : "UPLOAD PHOTO"}
                </button>
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink-2)]">
                  JPG, PNG OR WEBP · MAX 2 MB
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                  DISPLAY NAME
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                  USERNAME
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-mono text-sm text-[var(--ink)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                  BIO
                </label>
                <textarea
                  rows={2}
                  maxLength={240}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a brief bio…"
                  className="w-full p-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] resize-none focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                PRESENCE STATE
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "online", label: "ONLINE" },
                  { id: "away", label: "AWAY" },
                  { id: "offline", label: "OFFLINE" },
                ].map((item) => {
                  const selected = presence === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPresence(item.id)}
                      className={`px-3 py-1.5 rounded-[2px] border font-mono text-[11px] uppercase tracking-[0.08em] inline-flex items-center gap-2 cursor-pointer transition-colors ${
                        selected
                          ? "border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--ink)] font-semibold"
                          : "border-[var(--rule)] bg-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
                      }`}
                    >
                      <svg viewBox="0 0 10 10" className="w-2 h-2" aria-hidden="true">
                        <circle
                          cx="5"
                          cy="5"
                          r="3.75"
                          fill={item.id === "online" ? "var(--signal)" : "none"}
                          stroke={
                            item.id === "online"
                              ? "var(--signal)"
                              : item.id === "away"
                                ? "var(--ink)"
                                : "var(--ink-2)"
                          }
                          strokeDasharray={item.id === "away" ? "2 1.5" : undefined}
                          strokeWidth="1.25"
                        />
                      </svg>
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Appearance Theme Picker */}
          <section
            id="settings-sec-appearance"
            className="pt-6 border-t border-[var(--rule)] space-y-3"
          >
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                APPEARANCE
              </p>
              <p className="font-serif-ledger text-[15px] text-[var(--ink-2)] mt-1">
                Switch between light Paper and Darkroom contrast sheets.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`p-4 rounded-[2px] border text-left cursor-pointer transition-colors ${
                  theme === "light"
                    ? "border-[var(--signal)] bg-[var(--paper)]"
                    : "border-[var(--rule)] hover:border-[var(--rule-strong)]"
                }`}
              >
                <div className="h-10 bg-[#F2EEE6] border border-[#16140F]/20 px-2.5 flex items-center justify-between mb-3">
                  <span className="font-serif-ledger text-sm text-[#16140F]">Aa Ledger</span>
                  <span className="w-4 h-2 bg-[#E8441C]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-serif-ledger text-base text-[var(--ink)]">Paper</p>
                    <p className="font-mono text-[10px] uppercase text-[var(--ink-2)]">
                      DAYLIGHT LEDGER
                    </p>
                  </div>
                  {theme === "light" && (
                    <span className="font-mono text-[10px] uppercase text-[var(--signal)] font-semibold">
                      ACTIVE
                    </span>
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`p-4 rounded-[2px] border text-left cursor-pointer transition-colors ${
                  theme === "dark"
                    ? "border-[var(--signal)] bg-[var(--paper)]"
                    : "border-[var(--rule)] hover:border-[var(--rule-strong)]"
                }`}
              >
                <div className="h-10 bg-[#0E0D0B] border border-[#ECE7DA]/20 px-2.5 flex items-center justify-between mb-3">
                  <span className="font-serif-ledger text-sm text-[#ECE7DA]">Aa Ledger</span>
                  <span className="w-4 h-2 bg-[#FF5A2B]" />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-serif-ledger text-base text-[var(--ink)]">Darkroom</p>
                    <p className="font-mono text-[10px] uppercase text-[var(--ink-2)]">
                      SAFELIGHT NIGHT
                    </p>
                  </div>
                  {theme === "dark" && (
                    <span className="font-mono text-[10px] uppercase text-[var(--signal)] font-semibold">
                      ACTIVE
                    </span>
                  )}
                </div>
              </button>
            </div>
          </section>

          {/* Notification Switches */}
          <section
            id="settings-sec-notifications"
            className="pt-6 border-t border-[var(--rule)] space-y-3"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              NOTIFICATIONS &amp; RECEIPTS
            </p>
            <div className="divide-y divide-[var(--rule)] border border-[var(--rule)] rounded-[2px] bg-[var(--paper)]">
              {[
                {
                  key: "directMessages",
                  label: "Direct Message Alerts",
                  sub: "Notify immediately on incoming private threads",
                },
                {
                  key: "groupInvites",
                  label: "Group Invitations",
                  sub: "Alert when added to a workspace group",
                },
                {
                  key: "soundAlerts",
                  label: "Sound Alerts",
                  sub: "Play subtle chime for incoming messages",
                },
                {
                  key: "readReceipts",
                  label: "Read Receipts",
                  sub: "Broadcast confirmation marks when entries are read",
                },
              ].map(({ key, label, sub }) => {
                const enabled = toggles[key];
                return (
                  <div
                    key={key}
                    className="px-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <p className="font-serif-ledger text-[17px] text-[var(--ink)]">{label}</p>
                      <p className="font-serif-ledger text-xs text-[var(--ink-2)]">{sub}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={label}
                      onClick={() => toggleSetting(key)}
                      className={`w-10 h-5 p-0.5 rounded-[2px] border cursor-pointer shrink-0 transition-colors ${
                        enabled
                          ? "bg-[var(--signal)] border-[var(--signal)]"
                          : "bg-[var(--sheet)] border-[var(--rule-strong)]"
                      }`}
                    >
                      <span
                        className={`block w-3.5 h-3.5 rounded-[1px] transition-transform ${
                          enabled
                            ? "translate-x-5 bg-[var(--signal-ink)]"
                            : "translate-x-0 bg-[var(--ink-2)]"
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Privacy & Security */}
          <section
            id="settings-sec-privacy-security"
            className="pt-6 border-t border-[var(--rule)] space-y-2"
          >
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              SECURITY MODEL
            </p>
            <div className="p-4 border border-[var(--rule)] rounded-[2px] bg-[var(--paper)]">
              <p className="font-serif-ledger text-base text-[var(--ink)]">
                Standard Authenticated Session
              </p>
              <p className="font-serif-ledger text-sm text-[var(--ink-2)] mt-0.5">
                Protected by HttpOnly JWT cookies and bcrypt password hashing. Messages are persisted on the server; client-to-server transport runs over HTTPS and WSS.
              </p>
            </div>
          </section>

          {/* Account Row */}
          <section
            id="settings-sec-account"
            className="pt-6 border-t border-[var(--rule)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                SIGNED IN ACCOUNT
              </p>
              <p className="font-serif-ledger text-lg text-[var(--ink)] truncate mt-0.5">
                {activeUser?.email || "—"}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2 rounded-[2px] border border-[var(--rule-strong)] text-[var(--signal)] hover:bg-[var(--signal)] hover:text-[var(--signal-ink)] font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer transition-colors shrink-0"
            >
              SIGN OUT
            </button>
          </section>

          {/* Submit Footer */}
          <div className="pt-4 border-t border-[var(--rule)] pb-6 flex items-center justify-end gap-4">
            {savedNotice && (
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ok)] font-medium">
                PREFERENCES SAVED
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-[2px] bg-[var(--signal)] disabled:opacity-50 text-[var(--signal-ink)] font-mono text-[11px] font-medium uppercase tracking-[0.08em] cursor-pointer"
            >
              {saving ? "SAVING…" : "SAVE CHANGES"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
