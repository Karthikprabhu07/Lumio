import { useState } from "react";
import { Plus, Search, MessageSquarePlus, Copy, Check } from "lucide-react";
import { useSocket } from "../context/SocketContext";
import NotificationBell from "./NotificationBell";
import { formatSidebarTime } from "../utils/formatTime";

function SidebarSkeletonRows() {
  return (
    <div className="p-2.5 space-y-2">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="min-h-[64px] md:min-h-0 p-2.5 rounded-lg flex items-center gap-3 bg-[var(--elevated)]/60 border border-[var(--bevel-bottom)]"
        >
          <div className="w-10 h-10 rounded-full skeleton-shimmer shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="h-3.5 w-24 rounded skeleton-shimmer" />
              <div className="h-2.5 w-10 rounded skeleton-shimmer" />
            </div>
            <div className="h-3 w-36 rounded skeleton-shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ConversationSidebar({
  conversations,
  selectedId,
  filter,
  isLoading = false,
  onFilterChange,
  onSelectConversation,
  onNewChat,
  onOpenSearch,
  connectCode = "",
  notificationItems = [],
  unreadCount = 0,
  notificationsOpen,
  onNotificationsOpenChange,
  onMarkAllNotificationsRead,
}) {
  const { isConnected } = useSocket();
  const [copiedCode, setCopiedCode] = useState(false);

  const filtered = conversations.filter((conv) => {
    if (filter === "direct") return conv.type === "private";
    if (filter === "groups") return conv.type === "group";
    if (filter === "unread") return conv.unread > 0;
    return true;
  });

  const onlineThreadsCount = conversations.filter((c) => c.online).length;

  const handleCopyConnectCode = async () => {
    if (!connectCode) return;
    try {
      await navigator.clipboard.writeText(connectCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <aside className="w-full md:w-[280px] quartz-panel border-x-0 md:border-x rounded-none md:rounded-xl flex flex-col h-full overflow-hidden shrink-0 transition-colors duration-200">
      {/* Header: LUMIO + LIVE dot + Mobile Bell + New Chat Button */}
      <div className="px-3.5 pt-[max(0.75rem,env(safe-area-inset-top))] md:pt-3.5 pb-3 border-b border-[var(--bevel-bottom)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/lumio-icon.png"
              alt="Lumio"
              className="w-7 h-7 md:w-6 md:h-6 rounded-lg object-cover shrink-0"
            />
            <span className="font-semibold tracking-tight text-base md:text-sm text-[var(--text-primary)]">
              LUMIO
            </span>
            <span
              title={isConnected ? "Socket connected" : "Connecting"}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--elevated)] border border-[var(--bevel-bottom)] font-mono text-[9px] uppercase text-[var(--text-secondary)]"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isConnected ? "bg-[#10B981]" : "bg-[var(--text-muted)]"
                }`}
              />
              {isConnected ? "LIVE" : "SYNC"}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="md:hidden">
              <NotificationBell
                items={notificationItems}
                unreadCount={unreadCount}
                isOpen={notificationsOpen}
                onOpenChange={onNotificationsOpenChange}
                onSelectConversation={onSelectConversation}
                onMarkAllRead={onMarkAllNotificationsRead}
                placement="header"
              />
            </div>

            <button
              type="button"
              onClick={onNewChat}
              title="New Chat"
              aria-label="New Chat"
              className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 w-11 h-11 md:w-8 md:h-8 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] text-[var(--action-ink)] flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Compact Connect Code Copy Strip */}
        {connectCode && (
          <div className="md:hidden px-3 py-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] shrink-0">
                Code
              </span>
              <span className="font-mono text-xs font-semibold tracking-wider text-[var(--text-primary)] truncate">
                {connectCode}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyConnectCode}
              aria-label="Copy connect code"
              className="min-h-[36px] px-2.5 py-1 rounded-md bg-[var(--panel-solid)] border border-[var(--bevel-top)] text-[11px] font-mono uppercase text-[var(--text-primary)] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="w-3 h-3 text-[#10B981]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-[var(--text-secondary)]" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Recessed Search Trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full min-h-[44px] md:min-h-0 h-11 md:h-9 px-3 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] flex items-center justify-between text-sm md:text-xs text-[var(--text-secondary)] transition cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="w-4 h-4 md:w-3.5 md:h-3.5 text-[var(--text-muted)] shrink-0" />
            <span className="truncate">Search chats and messages...</span>
          </span>
          <kbd className="hidden md:inline font-mono text-[10px] text-[var(--text-muted)] shrink-0">
            ⌘K
          </kbd>
        </button>

        {/* Compact Segmented Filter */}
        <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[var(--elevated)] border border-[var(--bevel-bottom)]">
          {[
            { id: "all", label: "All" },
            { id: "direct", label: "Direct" },
            { id: "groups", label: "Groups" },
          ].map((tab) => {
            const active = filter === tab.id || (filter === "unread" && tab.id === "all");
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`min-h-[40px] md:min-h-0 py-2 md:py-1 rounded-md text-xs md:text-[11px] font-medium transition cursor-pointer ${
                  active
                    ? "quartz-facet bg-[var(--panel-solid)] border-t border-l border-[var(--bevel-top)] text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading ? (
          <SidebarSkeletonRows />
        ) : filtered.length === 0 ? (
          <div className="h-full min-h-56 flex flex-col items-center justify-center p-5 text-center">
            <div className="w-10 h-10 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-center mb-3">
              <MessageSquarePlus className="w-4 h-4 text-[var(--text-secondary)]" />
            </div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">No chats yet</p>
            <p className="text-xs text-[var(--text-muted)] mt-1 max-w-48">
              Start a direct message or group using the New Chat button above.
            </p>
          </div>
        ) : (
          filtered.map((conv) => {
            const isSelected = conv.id === selectedId;
            const hasUnread = conv.unread > 0;
            const isGroup = conv.type === "group";
            const groupChips = isGroup ? (conv.members || []).slice(0, 2) : [];

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={`relative w-full min-h-[64px] md:min-h-0 p-2.5 rounded-lg flex items-center gap-3 text-left transition cursor-pointer ${
                  isSelected
                    ? "quartz-facet border-t border-r border-b border-[var(--bevel-bottom)] border-l-2 border-l-[var(--text-primary)]"
                    : "border border-transparent hover:bg-[var(--hover-surface)]/75"
                }`}
              >
                {isGroup && !conv.avatarUrl && groupChips.length > 0 ? (
                  <div className="flex items-center shrink-0">
                    {groupChips.map((m, idx) => (
                      <div
                        key={m.id || idx}
                        className="w-7 h-7 rounded-full bg-[var(--elevated)] border border-[var(--bevel-top)] flex items-center justify-center font-mono text-[9px] font-semibold text-[var(--text-primary)] -ml-2 first:ml-0 overflow-hidden"
                      >
                        {m.avatarUrl || m.avatar?.url ? (
                          <img
                            src={m.avatarUrl || m.avatar?.url}
                            alt={m.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          m.initials
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`relative w-10 h-10 rounded-full bg-[var(--elevated)] border flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0 ${
                      conv.online && !isGroup
                        ? "border-[#10B981]/60 ring-2 ring-[#10B981]/25"
                        : "border-[var(--bevel-bottom)]"
                    }`}
                  >
                    {conv.avatarUrl ? (
                      <img
                        src={conv.avatarUrl}
                        alt={conv.name}
                        className="w-full h-full rounded-full object-cover"
                      />
                    ) : (
                      conv.initials
                    )}
                    {conv.online && !isGroup && (
                      <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#10B981] ring-2 ring-[var(--panel-solid)]" />
                    )}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      title={conv.name}
                      className={`text-sm truncate ${
                        hasUnread
                          ? "font-bold text-[var(--text-primary)]"
                          : "font-semibold text-[var(--text-primary)]"
                      }`}
                    >
                      {conv.name}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums shrink-0">
                      {conv.lastMessageAt
                        ? formatSidebarTime(conv.lastMessageAt, conv.timestamp)
                        : conv.timestamp}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p
                      className={`text-xs truncate ${
                        hasUnread
                          ? "font-medium text-[var(--text-primary)]"
                          : "text-[var(--text-secondary)]"
                      }`}
                    >
                      {conv.typing ? (
                        <span className="text-[var(--text-primary)] font-mono text-[11px]">
                          {conv.typingText || "typing..."}
                        </span>
                      ) : (
                        conv.lastMessage || "No messages yet"
                      )}
                    </p>
                    {hasUnread && (
                      <span className="px-1.5 py-0.5 min-w-5 text-center rounded-full bg-[var(--action-bg)] text-[var(--action-ink)] font-mono text-[10px] font-semibold shrink-0">
                        {conv.unread}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer */}
      <div className="px-3.5 py-2.5 border-t border-[var(--bevel-bottom)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#10B981]" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
            ONLINE • {onlineThreadsCount} ACTIVE
          </span>
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted)] tabular-nums">
          {conversations.length}
        </span>
      </div>
    </aside>
  );
}
