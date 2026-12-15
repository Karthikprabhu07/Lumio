import { useEffect, useRef, useState } from "react";
import { Upload, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const SECTIONS = ["Profile", "Notifications", "Appearance", "Privacy & Security", "Account"];
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export default function SettingsPage({ currentUser }) {
  const { user, updateProfile, uploadAvatar, logout } = useAuth();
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
    <div className="flex-1 flex flex-col md:flex-row h-full overflow-hidden bg-[#0F0F0E]">
      <aside className="w-full md:w-60 border-b md:border-b-0 md:border-r border-[#282825] p-3 flex md:flex-col gap-1 overflow-x-auto shrink-0">
        {SECTIONS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => setActiveSection(sec)}
            className={`px-3 py-2 rounded-lg text-xs font-medium text-left whitespace-nowrap transition cursor-pointer ${
              activeSection === sec
                ? "bg-[#1E1E1B] text-[#F4F1EA] border border-[#282825]"
                : "text-[#8E8D86] hover:text-[#F4F1EA]"
            }`}
          >
            {sec}
          </button>
        ))}
      </aside>

      <form
        onSubmit={handleSave}
        className="flex-1 overflow-y-auto p-6 lg:p-10 max-w-2xl space-y-8"
      >
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF5722]">
            {activeSection}
          </p>
          <h2 className="text-2xl font-bold mt-1">Profile & Preferences</h2>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-[#161614] border border-[#FF5722]/70 text-xs text-[#F4F1EA] flex items-start gap-2.5"
          >
            <span className="font-mono text-[10px] uppercase text-[#FF5722] pt-0.5 shrink-0">
              ERR
            </span>
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center gap-4 pb-6 border-b border-[#282825]">
          <input
            ref={avatarInputRef}
            type="file"
            className="hidden"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleAvatarSelected}
          />
          <div className="w-16 h-16 rounded-xl bg-[#161614] border border-[#282825] overflow-hidden flex items-center justify-center font-mono text-lg font-semibold">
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
              className="px-3.5 py-2 rounded-lg bg-[#161614] border border-[#282825] hover:border-[#F4F1EA]/50 disabled:opacity-60 text-xs font-medium inline-flex items-center gap-2 cursor-pointer transition"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploadingAvatar ? "Uploading..." : "Upload Photo"}
            </button>
            <p className="font-mono text-[10px] uppercase text-[#8E8D86]">
              JPG, PNG or WebP • Max 2MB (Cloudinary)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[10px] uppercase text-[#8E8D86] mb-1.5">
              Display Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#161614] border border-[#282825] focus:border-[#F4F1EA] text-sm focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[#8E8D86] mb-1.5">
              Username
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={30}
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-[#161614] border border-[#282825] focus:border-[#F4F1EA] text-sm focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] uppercase text-[#8E8D86] mb-1.5">
              Bio
            </label>
            <textarea
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a short bio..."
              className="w-full p-3 rounded-xl bg-[#161614] border border-[#282825] focus:border-[#F4F1EA] text-sm resize-none focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-2.5 pb-6 border-b border-[#282825]">
          <p className="font-mono text-[10px] uppercase text-[#8E8D86]">Presence Status</p>
          <div className="flex flex-wrap gap-2">
            {[
              { id: "online", label: "Online", dot: "bg-[#22C55E]" },
              { id: "away", label: "Away", dot: "bg-amber-400" },
              { id: "offline", label: "Offline", dot: "bg-[#8E8D86]" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPresence(item.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-2 border transition cursor-pointer ${
                  presence === item.id
                    ? "bg-[#1E1E1B] border-[#F4F1EA] text-[#F4F1EA]"
                    : "bg-[#161614] border-[#282825] text-[#8E8D86]"
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <p className="font-mono text-[10px] uppercase text-[#8E8D86]">
            Notification Controls
          </p>
          <div className="divide-y divide-[#282825] border border-[#282825] rounded-xl bg-[#161614]">
            {[
              { key: "directMessages", label: "Direct Message Alerts", sub: "Notify immediately on incoming private chats" },
              { key: "groupInvites", label: "Group Invitations", sub: "Alert when added to a new group room" },
              { key: "soundAlerts", label: "Sound Effects", sub: "Play subtle chime for new messages" },
              { key: "readReceipts", label: "Read Receipts", sub: "Show double-check ticks when messages are read" },
            ].map(({ key, label, sub }) => {
              const enabled = toggles[key];
              return (
                <div key={key} className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#F4F1EA]">{label}</p>
                    <p className="text-xs text-[#8E8D86]">{sub}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => toggleSetting(key)}
                    className={`w-10 h-5.5 rounded-full p-0.5 transition cursor-pointer shrink-0 ${
                      enabled ? "bg-[#FF5722]" : "bg-[#282825]"
                    }`}
                  >
                    <span
                      className={`block w-4.5 h-4.5 rounded-full bg-[#F4F1EA] transition-transform ${
                        enabled ? "translate-x-4.5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[#161614] border border-[#282825] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#8E8D86]">
              Authenticated Account
            </p>
            <p className="text-sm font-medium text-[#F4F1EA] truncate mt-0.5">
              {activeUser?.email || "—"}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="px-3.5 py-2 rounded-lg bg-[#0F0F0E] border border-[#282825] hover:border-[#FF5722] text-xs font-medium text-[#8E8D86] hover:text-[#FF5722] inline-flex items-center justify-center gap-2 transition cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          {savedNotice && (
            <span className="font-mono text-xs uppercase text-[#22C55E]">
              Preferences Saved
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-[#F4F1EA] hover:bg-white disabled:opacity-60 text-[#111110] text-xs font-semibold transition cursor-pointer"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
