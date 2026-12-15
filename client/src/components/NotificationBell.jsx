import { useEffect, useRef, useState } from "react";
import { Bell, CheckCheck, Users, X, ArrowRight } from "lucide-react";
import { formatSidebarTime } from "../utils/formatTime";

export default function NotificationBell({
  items = [],
  unreadCount = 0,
  isOpen: controlledOpen,
  onOpenChange,
  onSelectConversation,
  onMarkAllRead,
  placement = "rail",
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const setOpen = (next) => {
    const resolved = typeof next === "function" ? next(isOpen) : next;
    if (onOpenChange) {
      onOpenChange(resolved);
    } else {
      setUncontrolledOpen(resolved);
    }
  };

  const containerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={`Notifications (${unreadCount})`}
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className={`relative min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 md:w-10 md:h-10 rounded-lg flex items-center justify-center transition cursor-pointer ${
          isOpen
            ? "quartz-facet bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] text-[var(--text-primary)]"
            : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)]"
        }`}
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && (
          <>
            <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[var(--action-bg)] text-[var(--action-ink)] font-mono text-[9px] font-semibold flex items-center justify-center leading-none tabular-nums">
              {badgeLabel}
            </span>
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#10B981] animate-pulse" />
          </>
        )}
      </button>

      {isOpen && (
        <>
          {/* Mobile Backdrop */}
          <div
            onClick={() => setOpen(false)}
            className="md:hidden fixed inset-0 z-40 bg-[var(--overlay)] backdrop-blur-sm"
          />

          <div
            role="dialog"
            aria-label="Notifications"
            className={`fixed inset-x-0 bottom-0 z-50 max-h-[82dvh] rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))] flex flex-col quartz-panel overflow-hidden animate-msg-in md:absolute md:inset-auto md:bottom-auto md:max-h-[420px] md:w-80 md:rounded-xl md:pb-0 ${
              placement === "rail"
                ? "md:left-full md:bottom-0 md:ml-3"
                : "md:right-0 md:top-full md:mt-2"
            }`}
          >
            {/* Mobile Sheet Handle */}
            <div className="md:hidden flex justify-center pt-2.5 pb-1 shrink-0">
              <span className="w-9 h-1 rounded-full bg-[var(--bevel-top)]" />
            </div>

            <div className="px-4 py-3 border-b border-[var(--bevel-bottom)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[11px] uppercase tracking-wider font-semibold text-[var(--text-primary)]">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded bg-[var(--elevated)] border border-[var(--bevel-bottom)] font-mono text-[10px] text-[#10B981] tabular-nums">
                    {unreadCount} NEW
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {unreadCount > 0 && onMarkAllRead && (
                  <button
                    type="button"
                    onClick={() => {
                      onMarkAllRead();
                    }}
                    className="min-h-[36px] md:min-h-0 px-2.5 py-1 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] font-mono text-[10px] uppercase text-[var(--text-primary)] inline-flex items-center gap-1 cursor-pointer transition"
                  >
                    <CheckCheck className="w-3 h-3 text-[#10B981]" />
                    <span>Mark all read</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close notifications"
                  className="md:hidden min-w-[44px] min-h-[44px] -mr-2 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--bevel-bottom)]">
              {items.length === 0 ? (
                <div className="py-10 px-4 text-center">
                  <div className="w-10 h-10 mx-auto rounded-lg bg-[var(--elevated)] border border-[var(--bevel-bottom)] flex items-center justify-center mb-2.5">
                    <Bell className="w-4 h-4 text-[var(--text-muted)]" />
                  </div>
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    All caught up
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    Unread incoming messages will appear here.
                  </p>
                </div>
              ) : (
                items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      onSelectConversation?.(item.id);
                    }}
                    className="w-full min-h-[60px] px-4 py-3 flex items-center gap-3 text-left hover:bg-[var(--hover-surface)] transition cursor-pointer group"
                  >
                    <div className="relative w-10 h-10 rounded-full bg-[var(--elevated)] border border-[var(--bevel-top)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0 overflow-hidden">
                      {item.avatarUrl ? (
                        <img
                          src={item.avatarUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : item.type === "group" ? (
                        <Users className="w-4 h-4 text-[var(--text-secondary)]" />
                      ) : (
                        item.initials
                      )}
                      {item.online && item.type !== "group" && (
                        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-[var(--panel-solid)]" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {item.name}
                        </span>
                        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                          {item.lastMessageAt
                            ? formatSidebarTime(item.lastMessageAt, item.timestamp)
                            : item.timestamp}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {item.lastMessage || "New message"}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {item.unread > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-[var(--action-bg)] text-[var(--action-ink)] font-mono text-[9px] font-semibold tabular-nums">
                              {item.unread}
                            </span>
                          )}
                          <ArrowRight className="w-3 h-3 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition" />
                        </div>
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
