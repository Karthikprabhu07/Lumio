import { useEffect, useRef, useState } from "react";
import { useTheme } from "../context/ThemeContext";
import { useSocket } from "../context/SocketContext";

function formatDateline() {
  const now = new Date();
  const weekday = now
    .toLocaleDateString("en-US", { weekday: "short" })
    .toUpperCase();
  const day = String(now.getDate()).padStart(2, "0");
  const month = now
    .toLocaleDateString("en-US", { month: "short" })
    .toUpperCase();
  const year = now.getFullYear();
  return `${weekday} ${day} ${month} ${year}`;
}

export default function TopCommandBar({
  activeTab,
  onTabChange,
  onOpenSearch,
  onLogout,
  unreadAlerts = 0,
  currentUser,
}) {
  const { theme, toggleTheme } = useTheme();
  const { isConnected, onlineUserIds } = useSocket();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const isDark = theme === "dark";
  const onlinePeerCount = (() => {
    if (!onlineUserIds || onlineUserIds.size === 0) return 0;
    if (currentUser?.id && onlineUserIds.has(currentUser.id)) {
      return Math.max(0, onlineUserIds.size - 1);
    }
    return onlineUserIds.size;
  })();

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

  const dateline = `${formatDateline()} · ${onlinePeerCount} ${
    onlinePeerCount === 1 ? "THREAD" : "THREADS"
  } LIT`;

  return (
    <header className="h-12 w-full bg-[var(--sheet)] border-b border-[var(--rule-strong)] px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 z-30">
      {/* Left: LUMIO Wordmark + Live Socket Circle */}
      <button
        type="button"
        onClick={() => onTabChange("inbox")}
        title={isConnected ? "Socket connected" : "Socket offline"}
        className="flex items-center gap-2 shrink-0 cursor-pointer"
      >
        <span className="font-serif-ledger text-[22px] leading-none font-medium tracking-[-0.02em] text-[var(--ink)]">
          LUMIO
        </span>
        <svg
          viewBox="0 0 10 10"
          className="w-2.5 h-2.5 shrink-0"
          aria-hidden="true"
        >
          <circle
            cx="5"
            cy="5"
            r="3.75"
            fill={isConnected ? "var(--signal)" : "none"}
            stroke={isConnected ? "var(--signal)" : "var(--ink)"}
            strokeWidth="1.25"
          />
        </svg>
        <span className="sr-only">
          {isConnected ? "Realtime connection active" : "Realtime connection offline"}
        </span>
      </button>

      {/* Center: Mono Dateline + Navigation Tabs */}
      <div className="hidden md:flex items-center gap-6 min-w-0">
        <span className="hidden xl:inline font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] whitespace-nowrap">
          {dateline}
        </span>

        <nav
          aria-label="Primary sections"
          className="flex items-center gap-5 shrink-0"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`py-1 font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "border-[var(--ink)] text-[var(--ink)] font-medium"
                    : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right: Underlined ⌘K Search Line, Theme Toggle, Alerts, 28px Initials Dropdown */}
      <div className="flex items-center gap-3 sm:gap-4 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden sm:flex items-center justify-between w-36 lg:w-48 h-7 border-b border-[var(--rule-strong)] hover:border-[var(--signal)] text-left cursor-pointer transition-colors"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] truncate">
            SEARCH…
          </span>
          <kbd className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink)] shrink-0 ml-2">
            ⌘K
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenSearch}
          aria-label="Search conversations and messages"
          className="sm:hidden font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] border-b border-[var(--rule-strong)] pb-0.5 cursor-pointer"
        >
          ⌘K
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to Paper light theme" : "Switch to Darkroom dark theme"}
          className="font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer whitespace-nowrap"
        >
          <span className="hidden lg:inline">
            <span
              className={
                !isDark
                  ? "text-[var(--ink)] underline underline-offset-4 decoration-2"
                  : "text-[var(--ink-2)]"
              }
            >
              PAPER
            </span>
            <span className="text-[var(--ink-2)] mx-1">/</span>
            <span
              className={
                isDark
                  ? "text-[var(--ink)] underline underline-offset-4 decoration-2"
                  : "text-[var(--ink-2)]"
              }
            >
              DARKROOM
            </span>
          </span>
          <span className="lg:hidden text-[var(--ink)]">
            {isDark ? "DARKROOM" : "PAPER"}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("settings")}
          aria-label={`Alerts (${unreadAlerts})`}
          className={`font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer whitespace-nowrap transition-colors ${
            unreadAlerts > 0
              ? "text-[var(--signal)] font-semibold"
              : "text-[var(--ink-2)] hover:text-[var(--ink)]"
          }`}
        >
          {unreadAlerts > 0 ? `ALERTS (${unreadAlerts})` : "ALERTS (0)"}
        </button>

        {/* 28px Square Initials + Dropdown */}
        <div ref={menuRef} className="relative">
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label="Account menu"
            className="w-7 h-7 rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper)] flex items-center justify-center font-mono text-[11px] font-medium uppercase text-[var(--ink)] overflow-hidden cursor-pointer hover:border-[var(--signal)] transition-colors"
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
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-56 bg-[var(--sheet)] border border-[var(--rule-strong)] rounded-[2px] divide-y divide-[var(--rule)] z-50"
            >
              <div className="px-3.5 py-2.5">
                <p className="font-serif-ledger text-base font-medium text-[var(--ink)] truncate">
                  {currentUser?.name || "Account"}
                </p>
                {currentUser?.handle && (
                  <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] truncate">
                    {currentUser.handle}
                  </p>
                )}
              </div>

              <div className="py-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onTabChange("settings");
                  }}
                  className="w-full px-3.5 py-2 text-left font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] hover:bg-[var(--paper)] cursor-pointer transition-colors"
                >
                  Settings &amp; Profile
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    toggleTheme();
                  }}
                  className="w-full px-3.5 py-2 text-left font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--paper)] cursor-pointer transition-colors"
                >
                  Switch Theme ({isDark ? "Paper" : "Darkroom"})
                </button>
              </div>

              {onLogout && (
                <div className="py-1">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full px-3.5 py-2 text-left font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] hover:bg-[var(--paper)] cursor-pointer transition-colors"
                  >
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
