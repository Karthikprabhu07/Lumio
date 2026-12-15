import { useEffect, useRef, useState } from "react";
import { Search, Bell, Sun, Moon, Settings, LogOut } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useSocket } from "../context/SocketContext";

const PRESENCE_DOT = {
  online: "bg-[var(--matcha)]",
  away: "bg-[var(--slate-accent)]",
  offline: "bg-[var(--ink-muted)]",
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
    { id: "inbox", label: "Journal" },
    { id: "groups", label: "Groups" },
    { id: "settings", label: "Settings" },
  ];

  const presenceDotClass = PRESENCE_DOT[currentUser?.presence] || PRESENCE_DOT.online;

  return (
    <header className="h-[52px] w-full bg-[var(--surface)] border-b border-[var(--border)] px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-30 transition-colors duration-200">
      {/* Left: Shippori Mincho Wordmark + Square Vermilion Hanko Dot + Real Socket Status */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onTabChange("inbox")}
          className="flex items-center gap-2 cursor-pointer"
        >
          <span className="font-display text-[22px] leading-none font-semibold tracking-tight text-[var(--ink)]">
            LUMIO
          </span>
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-[1px] ${
              isConnected
                ? "bg-[var(--seal)]"
                : "border border-[var(--ink-muted)] bg-transparent"
            }`}
          />
        </button>

        <span
          title={isConnected ? "Socket connection live" : "Socket offline"}
          className={`hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border font-mono text-[10px] uppercase tracking-wider ${
            isConnected
              ? "border-[var(--seal)] text-[var(--seal)] bg-[var(--seal-tint)]"
              : "border-[var(--border)] text-[var(--ink-muted)] bg-[var(--elevated)]"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-[1px] ${
              isConnected ? "bg-[var(--matcha)]" : "bg-[var(--ink-muted)]"
            }`}
          />
          {isConnected ? "LIVE" : "OFFLINE"}
        </span>
      </div>

      {/* Center: Underlined Tab Navigation + Rectangular Notebook Index Search */}
      <div className="hidden md:flex items-center gap-5 min-w-0">
        <nav aria-label="Workspace sections" className="flex items-center gap-5 shrink-0">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`py-1.5 font-mono text-[11px] uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? "border-[var(--seal)] text-[var(--ink)] font-semibold"
                    : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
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
          className="hidden lg:flex items-center justify-between w-52 xl:w-64 h-8 px-3 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink-muted)] transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2 text-xs truncate">
            <Search className="w-3.5 h-3.5 text-[var(--slate-accent)] shrink-0" />
            <span className="truncate">Index search…</span>
          </span>
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm border border-[var(--border)] bg-[var(--surface)] text-[var(--ink-muted)] shrink-0">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Search Icon (Mobile/Tablet), Theme Toggle, Bell, Rounded-Square Avatar + Dropdown */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search notebook index"
          className="lg:hidden p-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Sumi-Ink Dark theme" : "Switch to Washi Cream Light theme"}
          title={isLight ? "Sumi-Ink Charcoal (Dark)" : "Washi Cream (Light)"}
          className="p-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => onTabChange("settings")}
          aria-label={`Notifications (${unreadAlerts})`}
          className="relative p-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
        >
          <Bell className="w-4 h-4" />
          {unreadAlerts > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-[1px] bg-[var(--seal)]" />
          )}
        </button>

        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Account menu"
            className="relative w-8 h-8 rounded-md bg-[var(--elevated)] border border-[var(--border)] hover:border-[var(--seal)] flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--ink)] overflow-hidden cursor-pointer transition-colors"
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
              className={`absolute bottom-0.5 right-0.5 w-2 h-2 rounded-[1px] ${presenceDotClass} ring-1 ring-[var(--surface)]`}
            />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-1.5 w-56 rounded-md bg-[var(--elevated)] border border-[var(--border)] divide-y divide-[var(--divider)] z-50 overflow-hidden"
            >
              <div className="px-3.5 py-2.5 bg-[var(--surface)]">
                <p className="font-display text-base font-medium text-[var(--ink)] truncate">
                  {currentUser?.name || "Workspace User"}
                </p>
                {currentUser?.handle && (
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] truncate mt-0.5">
                    {currentUser.handle}
                  </p>
                )}
              </div>

              <div className="p-1 space-y-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onTabChange("settings");
                  }}
                  className="w-full px-2.5 py-2 rounded-md text-left text-xs text-[var(--ink)] hover:bg-[var(--hover-surface)] inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  <Settings className="w-3.5 h-3.5 text-[var(--slate-accent)]" />
                  Profile &amp; Settings
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={toggleTheme}
                  className="w-full px-2.5 py-2 rounded-md text-left text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--hover-surface)] inline-flex items-center gap-2 cursor-pointer transition-colors"
                >
                  {isLight ? (
                    <Moon className="w-3.5 h-3.5 text-[var(--slate-accent)]" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-[var(--slate-accent)]" />
                  )}
                  {isLight ? "Sumi-Ink Charcoal" : "Washi Cream Paper"}
                </button>
              </div>

              {onLogout && (
                <div className="p-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-2.5 py-2 rounded-md text-left text-xs text-[var(--seal)] hover:bg-[var(--seal-tint)] inline-flex items-center gap-2 cursor-pointer transition-colors"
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
