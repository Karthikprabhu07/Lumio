import { Search, Bell, Settings, LogOut, Sun, Moon } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

const PRESENCE_DOT = {
  online: "bg-[var(--status-online)]",
  away: "bg-amber-400",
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

  const tabs = [
    { id: "inbox", label: "Inbox" },
    { id: "groups", label: "Groups" },
    { id: "settings", label: "Settings" },
  ];

  const presenceDotClass = PRESENCE_DOT[currentUser?.presence] || PRESENCE_DOT.online;

  return (
    <header className="h-14 w-full spatial-panel border-x-0 border-t-0 md:border md:rounded-2xl backdrop-blur-xl bg-[var(--bg-panel-translucent)] px-4 lg:px-5 flex items-center justify-between gap-3 shrink-0 z-20 transition-colors duration-200">
      {/* Left: LUMIO Geometric Wordmark + Pulsing Teal Live Dot */}
      <button
        type="button"
        onClick={() => onTabChange("inbox")}
        className="flex items-center gap-2.5 cursor-pointer group shrink-0"
      >
        <span className="font-display text-sm font-bold tracking-[0.22em] text-[var(--text-primary)]">
          LUMIO
        </span>
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-teal)] opacity-60" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--accent-teal)]" />
        </span>
      </button>

      {/* Center: Glassmorphic Command Search Trigger */}
      <button
        type="button"
        onClick={onOpenSearch}
        className="hidden sm:flex items-center justify-between w-full max-w-md h-9 px-3.5 rounded-xl bg-[var(--bg-elevated)]/80 backdrop-blur-md border border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition cursor-pointer"
      >
        <span className="flex items-center gap-2.5 text-xs">
          <Search className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
          <span>Search people, chats, or messages...</span>
        </span>
        <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-[var(--bg-panel)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
          ⌘K
        </kbd>
      </button>

      {/* Right: Pill Tabs + Theme Toggle + Alerts + Avatar */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        <nav className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  isActive
                    ? "bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search"
          className="sm:hidden p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Obsidian Dark theme" : "Switch to Warm Alabaster Light theme"}
          title={isLight ? "Switch to Obsidian Dark" : "Switch to Warm Alabaster Light"}
          className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("settings")}
          aria-label="Notifications"
          className="relative p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {unreadAlerts > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--status-unread)] ring-2 ring-[var(--bg-panel)]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("settings")}
          className="flex items-center gap-2 pl-1 pr-1.5 py-1 rounded-xl hover:bg-[var(--bg-hover)] transition cursor-pointer"
          title="Profile & Settings"
        >
          <div className="relative w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--text-primary)]">
            {currentUser?.avatar?.url ? (
              <img
                src={currentUser.avatar.url}
                alt={currentUser.name}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              currentUser?.initials || "U"
            )}
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ${presenceDotClass} ring-2 ring-[var(--bg-panel)]`}
            />
          </div>
          <Settings className="w-3.5 h-3.5 text-[var(--text-secondary)] hidden lg:block" />
        </button>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sign out"
            title="Sign Out"
            className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--status-unread)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
}
