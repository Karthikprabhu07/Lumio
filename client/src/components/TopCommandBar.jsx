import { useEffect, useRef, useState } from "react";
import { Search, Bell, Sun, Moon, Settings, LogOut } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useSocket } from "../context/SocketContext";

const PRESENCE_DOT = {
  online: "bg-[var(--status-online)]",
  away: "bg-[var(--accent-gold)]",
  offline: "bg-[var(--text-muted)]",
};

export default function TopCommandBar({
  activeTab,
  onTabChange,
  onOpenSearch,
  onLogout,
  unreadAlerts = 0,
  currentUser,
}) {
  const { isLight, toggleTheme } = useTheme();
  const { isConnected } = useSocket();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const tabs = [
    { id: "inbox", label: "Threads" },
    { id: "groups", label: "Groups" },
    { id: "settings", label: "Settings" },
  ];

  const presenceDotClass = PRESENCE_DOT[currentUser?.presence] || PRESENCE_DOT.online;

  return (
    <header className="h-14 w-full glass-panel glass-border-top rounded-none md:rounded-2xl border-x-0 border-t-0 md:border-x md:border-t px-4 flex items-center justify-between gap-3 shrink-0 z-30 transition-colors duration-200">
      {/* Left: Brand LUMIO with Glowing Champagne-Gold Ring + LIVE Capsule Badge */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onTabChange("inbox")}
          className="flex items-center gap-2.5 cursor-pointer group"
        >
          <span
            className={`w-3 h-3 rounded-full border-2 transition ${
              isConnected
                ? "border-[var(--accent-gold)] shadow-[0_0_12px_var(--accent-gold)]"
                : "border-[var(--text-muted)]"
            }`}
          />
          <span className="font-display text-2xl leading-none tracking-tight text-[var(--text-primary)]">
            LUMIO
          </span>
        </button>

        <span
          title={isConnected ? "Socket connected" : "Connecting socket"}
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono text-[10px] uppercase tracking-wider ${
            isConnected
              ? "border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] text-[var(--accent-gold)]"
              : "border-[var(--border-specular)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              isConnected ? "bg-[var(--status-online)] animate-pulse" : "bg-[var(--text-muted)]"
            }`}
          />
          {isConnected ? "LIVE · READY" : "SYNCING"}
        </span>
      </div>

      {/* Center: Segmented Glass Pill Switcher */}
      <nav
        aria-label="Workspace sections"
        className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] shrink-0"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                isActive
                  ? "bg-[var(--accent-gold-tint)] text-[var(--text-primary)] border-b-2 border-[var(--accent-gold)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Center-Right + Right: Search Capsule, Theme Toggle, Bell & Avatar Dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden lg:flex items-center justify-between w-56 xl:w-64 h-9 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] transition cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs truncate">
            <Search className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
            <span className="truncate">Search threads, files...</span>
          </span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-canvas)]/60 border border-[var(--border-specular)] text-[var(--text-secondary)] shrink-0">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search threads and files"
          className="lg:hidden p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Spatial Obsidian Dark" : "Switch to Alabaster Warm Light"}
          title={isLight ? "Spatial Obsidian Dark" : "Alabaster Warm Light"}
          className="p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition cursor-pointer"
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("settings")}
          aria-label={`Notifications (${unreadAlerts})`}
          className="relative p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {unreadAlerts > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--accent-gold)] shadow-[0_0_8px_var(--accent-gold)]" />
          )}
        </button>

        {/* Square-Rounded User Avatar + Dropdown */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Account menu"
            className="relative w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-gold-soft)] flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--text-primary)] overflow-hidden cursor-pointer hover:border-[var(--accent-gold)] transition"
          >
            {currentUser?.avatar?.url ? (
              <img
                src={currentUser.avatar.url}
                alt={currentUser.name}
                className="w-full h-full object-cover"
              />
            ) : (
              currentUser?.initials || "U"
            )}
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${presenceDotClass} ring-2 ring-[var(--bg-card-solid)]`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 glass-panel glass-border-top divide-y divide-[var(--border-specular)] z-50 overflow-hidden"
            >
              <div className="px-3.5 py-2.5">
                <p className="font-display text-lg leading-tight text-[var(--text-primary)] truncate">
                  {currentUser?.name || "Workspace User"}
                </p>
                {currentUser?.handle && (
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] truncate mt-0.5">
                    {currentUser.handle}
                  </p>
                )}
              </div>

              <div className="p-1.5 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onTabChange("settings");
                  }}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-2 cursor-pointer transition"
                >
                  <Settings className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  Profile &amp; Settings
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={toggleTheme}
                  className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-2 cursor-pointer transition"
                >
                  {isLight ? (
                    <Moon className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  )}
                  {isLight ? "Obsidian Dark Mode" : "Alabaster Light Mode"}
                </button>
              </div>

              {onLogout && (
                <div className="p-1.5">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--status-unread)] hover:bg-[var(--status-unread-soft)] inline-flex items-center gap-2 cursor-pointer transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
