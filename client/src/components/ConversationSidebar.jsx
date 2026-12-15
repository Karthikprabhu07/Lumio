import { Plus, Search, MessageSquarePlus } from "lucide-react";

function SidebarSkeletonRows() {
  return (
    <div className="p-2.5 space-y-2">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="px-3 py-3 rounded-xl flex items-center gap-3 bg-[var(--bg-elevated)]/50"
        >
          <div className="w-10 h-10 rounded-xl skeleton-shimmer shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="h-3.5 w-28 rounded-md skeleton-shimmer" />
              <div className="h-2.5 w-10 rounded-md skeleton-shimmer" />
            </div>
            <div className="h-3 w-44 rounded-md skeleton-shimmer" />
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
}) {
  const filtered = conversations.filter((conv) => {
    if (filter === "direct") return conv.type === "private";
    if (filter === "groups") return conv.type === "group";
    if (filter === "unread") return conv.unread > 0;
    return true;
  });

  const onlineContacts = conversations.filter((c) => c.type === "private" && c.online);

  return (
    <aside className="w-full md:w-[320px] spatial-panel border-0 md:border md:rounded-2xl flex flex-col h-full overflow-hidden shrink-0 transition-colors duration-200">
      {/* Mobile Search Trigger + Active Now Rail */}
      <div className="md:hidden px-3.5 pt-3 space-y-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-2.5 text-xs text-[var(--text-secondary)]"
        >
          <Search className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
          <span>Search messages or people...</span>
        </button>

        {onlineContacts.length > 0 && (
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-2">
              Active Now ({onlineContacts.length})
            </p>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {onlineContacts.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onSelectConversation(person.id)}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                  <div className="relative w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] ring-2 ring-[var(--status-online)]/35 flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] group-hover:scale-105 transition">
                    {person.initials}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-panel)]" />
                  </div>
                  <span className="text-[11px] text-[var(--text-secondary)] truncate max-w-14">
                    {person.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Segmented Filter Pill Bar + Teal "+ New" Button */}
      <div className="px-3.5 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-0.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          {[
            { id: "all", label: "All" },
            { id: "direct", label: "Direct" },
            { id: "groups", label: "Groups" },
            { id: "unread", label: "Unread" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onFilterChange(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                filter === tab.id
                  ? "bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="hidden md:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] text-[var(--accent-on-teal)] text-xs font-semibold transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer shrink-0 shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {isLoading ? (
          <SidebarSkeletonRows />
        ) : filtered.length === 0 ? (
          <div className="h-full min-h-64 flex flex-col items-center justify-center p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mb-3">
              <MessageSquarePlus className="w-5 h-5 text-[var(--accent-teal)]" />
            </div>
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              No conversations here
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-52">
              Start a private message or create a workspace group with + New.
            </p>
            <button
              type="button"
              onClick={onNewChat}
              className="mt-4 px-3.5 py-2 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] text-[var(--accent-on-teal)] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Start New Chat
            </button>
          </div>
        ) : (
          filtered.map((conv) => {
            const isSelected = conv.id === selectedId;
            const hasUnread = conv.unread > 0;
            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={`relative w-full px-3 py-3 rounded-xl flex items-center gap-3 text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? "bg-[var(--accent-teal-soft)] border border-[var(--accent-teal)]/25"
                    : "border border-transparent hover:bg-[var(--bg-hover)]"
                }`}
              >
                {isSelected && (
                  <span className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[var(--accent-teal)] shadow-[0_0_10px_var(--accent-teal)]" />
                )}

                <div
                  className={`relative w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0 ${
                    conv.online && conv.type === "private"
                      ? "border-[var(--status-online)]/40"
                      : "border-[var(--border-subtle)]"
                  }`}
                >
                  {conv.initials}
                  {conv.online && conv.type === "private" && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-panel)]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-sm truncate ${
                        hasUnread
                          ? "font-bold text-[var(--text-primary)]"
                          : "font-semibold text-[var(--text-primary)]"
                      }`}
                    >
                      {conv.name}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                      {conv.timestamp}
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
                        <span className="text-[var(--accent-teal)] font-mono text-[11px] animate-pulse">
                          typing...
                        </span>
                      ) : (
                        conv.lastMessage
                      )}
                    </p>
                    {hasUnread && (
                      <span className="px-1.5 py-0.5 min-w-5 text-center rounded-full bg-[var(--status-unread)] text-white font-mono text-[10px] font-semibold shrink-0">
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
    </aside>
  );
}
