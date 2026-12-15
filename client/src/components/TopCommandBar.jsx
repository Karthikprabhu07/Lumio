import { useEffect, useRef, useState } from "react";
import {
  MessageSquare,
  Users,
  Settings,
  Search,
  Sun,
  Moon,
  LogOut,
} from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { useSocket } from "../context/SocketContext";
import NotificationBell from "./NotificationBell";

const PRESENCE_DOT = {
  online: "bg-[#10B981]",
  away: "bg-[var(--text-secondary)]",
  offline: "bg-[var(--text-muted)]",
};

export default function TopCommandBar({
  activeTab,
  onTabChange,
  onOpenSearch,
  onLogout,
  unreadAlerts = 0,
  currentUser,
  notificationItems = [],
  notificationsOpen,
  onNotificationsOpenChange,
  onSelectConversation,
  onMarkAllNotificationsRead,
  hideMobileHeader = false,
}) {
  const { isLight, toggleTheme } = useTheme();
  const { isConnected } = useSocket();
  const [menuOpen, setMenuOpen] = useState(false);
  const desktopMenuRef = useRef(null);
  const mobileMenuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e) => {
      const inDesktop = desktopMenuRef.current?.contains(e.target);
      const inMobile = mobileMenuRef.current?.contains(e.target);
      if (!inDesktop && !inMobile) {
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

  const navItems = [
    { id: "inbox", label: "Chats", icon: MessageSquare },
    { id: "groups", label: "Groups", icon: Users },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const presenceDotClass = PRESENCE_DOT[currentUser?.presence] || PRESENCE_DOT.online;

  return (
    <>
      {/* Desktop Slim 60px Vertical Quartz Icon Rail */}
      <aside
        aria-label="Primary workspace navigation"
        className="hidden md:flex flex-col items-center justify-between w-[60px] h-full quartz-panel rounded-xl py-3 px-2 shrink-0 z-30 transition-colors duration-200"
      >
        <div className="flex flex-col items-center gap-2 w-full">
          <button
            type="button"
            onClick={() => onTabChange("inbox")}
            title={isConnected ? "Lumio • Live" : "Lumio • Reconnecting"}
            aria-label="Lumio Chats"
            className="relative w-10 h-10 rounded-lg quartz-facet border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-center cursor-pointer transition hover:opacity-90"
          >
            <img
              src="/lumio-icon.png"
              alt="Lumio"
              className="w-7 h-7 rounded-xl object-cover"
            />
            <span
              className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${
                isConnected ? "bg-[#10B981]" : "bg-[var(--text-muted)]"
              }`}
            />
          </button>

          <div className="w-6 h-px bg-[var(--bevel-bottom)] my-1" />

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={isActive ? "page" : undefined}
                className={`w-10 h-10 rounded-lg flex items-center justify-center transition cursor-pointer ${
                  isActive
                    ? "quartz-facet bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
                }`}
              >
                <Icon className="w-4 h-4" />
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenSearch}
            title="Search (⌘K)"
            aria-label="Search chats and messages"
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col items-center gap-2 w-full">
          <NotificationBell
            items={notificationItems}
            unreadCount={unreadAlerts}
            isOpen={notificationsOpen}
            onOpenChange={onNotificationsOpenChange}
            onSelectConversation={onSelectConversation}
            onMarkAllRead={onMarkAllNotificationsRead}
            placement="rail"
          />

          <button
            type="button"
            onClick={toggleTheme}
            title={isLight ? "Switch to Black Quartz Dark" : "Switch to Frosted Alabaster Light"}
            aria-label={isLight ? "Switch to Black Quartz Dark" : "Switch to Frosted Alabaster Light"}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition cursor-pointer"
          >
            {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>

          <div ref={desktopMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Profile menu"
              className="relative w-10 h-10 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] overflow-hidden cursor-pointer"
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
                className={`absolute bottom-0.5 right-0.5 w-2.5 h-2.5 rounded-full ${presenceDotClass} ring-2 ring-[var(--panel-solid)]`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute left-full ml-3 bottom-0 w-56 quartz-panel rounded-xl divide-y divide-[var(--bevel-bottom)] z-50 overflow-hidden"
              >
                <div className="px-3.5 py-2.5">
                  <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {currentUser?.name || "User"}
                  </p>
                  {currentUser?.handle && (
                    <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)] truncate mt-0.5">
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
                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-primary)] hover:bg-[var(--hover-surface)] inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                    Settings
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={toggleTheme}
                    className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] inline-flex items-center gap-2 cursor-pointer"
                  >
                    {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                    {isLight ? "Dark Quartz Theme" : "Light Quartz Theme"}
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
                      className="w-full px-2.5 py-2 rounded-lg text-left text-xs text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] inline-flex items-center gap-2 cursor-pointer"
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
      </aside>

      {/* Mobile Slim Header (hidden when ConversationSidebar or ChatWindow owns mobile top edge) */}
      {!hideMobileHeader && (
        <header className="md:hidden w-full quartz-panel border-x-0 border-t-0 rounded-none pt-[env(safe-area-inset-top)] px-3.5 shrink-0 z-30">
          <div className="h-14 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => onTabChange("inbox")}
              className="min-h-[44px] flex items-center gap-2 cursor-pointer"
            >
              <img
                src="/lumio-icon.png"
                alt="Lumio"
                className="w-7 h-7 rounded-xl object-cover border border-[var(--bevel-top)] shrink-0"
              />
              <span className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
                LUMIO
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--elevated)] border border-[var(--bevel-bottom)] font-mono text-[9px] uppercase text-[var(--text-secondary)]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    isConnected ? "bg-[#10B981]" : "bg-[var(--text-muted)]"
                  }`}
                />
                {isConnected ? "LIVE" : "SYNC"}
              </span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenSearch}
                aria-label="Search chats"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isLight ? "Switch to Black Quartz Dark" : "Switch to Frosted Alabaster Light"}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] cursor-pointer"
              >
                {isLight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <NotificationBell
                items={notificationItems}
                unreadCount={unreadAlerts}
                isOpen={notificationsOpen}
                onOpenChange={onNotificationsOpenChange}
                onSelectConversation={onSelectConversation}
                onMarkAllRead={onMarkAllNotificationsRead}
                placement="header"
              />

              <div ref={mobileMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Profile menu"
                  className="relative min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer"
                >
                  <span className="w-8 h-8 rounded-full bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-center font-mono text-[11px] font-semibold text-[var(--text-primary)] overflow-hidden">
                    {currentUser?.avatar?.url ? (
                      <img
                        src={currentUser.avatar.url}
                        alt={currentUser.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      currentUser?.initials || "U"
                    )}
                  </span>
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="md:hidden absolute right-0 mt-2 w-52 quartz-panel rounded-xl divide-y divide-[var(--bevel-bottom)] z-50 overflow-hidden"
                  >
                    <div className="px-3 py-2">
                      <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                        {currentUser?.name || "User"}
                      </p>
                      {currentUser?.handle && (
                        <p className="font-mono text-[10px] text-[var(--text-secondary)] truncate">
                          {currentUser.handle}
                        </p>
                      )}
                    </div>
                    <div className="p-1.5 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onTabChange("settings");
                        }}
                        className="w-full min-h-[44px] px-2.5 py-2 rounded-lg text-left text-xs text-[var(--text-primary)] hover:bg-[var(--hover-surface)] cursor-pointer"
                      >
                        Settings
                      </button>
                      {onLogout && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            onLogout();
                          }}
                          className="w-full min-h-[44px] px-2.5 py-2 rounded-lg text-left text-xs text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] cursor-pointer"
                        >
                          Sign Out
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>
      )}
    </>
  );
}
