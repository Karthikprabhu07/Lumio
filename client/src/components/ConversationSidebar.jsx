import { Plus, Search, MessageSquarePlus } from "lucide-react";

function SidebarSkeletonRows() {
  return (
    <div className="p-2.5 space-y-2">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div
          key={idx}
          className="px-3 py-3 rounded-xl flex items-center gap-3 bg-[var(--bg-elevated)]/60 border border-[var(--border-specular)]"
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

function ActiveWaveform() {
  return (
    <span
      className="inline-flex items-end gap-[2px] h-3 shrink-0"
      aria-hidden="true"
      title="Active flow"
    >
      <span
        className="w-[2px] h-2 rounded-full bg-[var(--accent-gold)] animate-wave-bar"
        style={{ animationDelay: "0ms" }}
      />
      <span
        className="w-[2px] h-3 rounded-full bg-[var(--accent-gold)] animate-wave-bar"
        style={{ animationDelay: "180ms" }}
      />
      <span
        className="w-[2px] h-2.5 rounded-full bg-[var(--accent-gold)] animate-wave-bar"
        style={{ animationDelay: "360ms" }}
      />
    </span>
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
  const onlineThreadsCount = conversations.filter((c) => c.online).length;

  return (
    <aside className="w-full glass-panel glass-border-top rounded-none md:rounded-2xl border-0 md:border flex flex-col h-full overflow-hidden shrink-0 transition-colors duration-200">
      {/* Mobile Search + Active Now Strip */}
      <div className="md:hidden px-3.5 pt-3 space-y-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] flex items-center justify-between text-xs text-[var(--text-secondary)] cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <Search className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
            <span>Search threads, files...</span>
          </span>
          <kbd className="font-mono text-[10px]">⌘K</kbd>
        </button>

        {onlineContacts.length > 0 && (
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)] mb-2">
              ONLINE • {onlineContacts.length} ACTIVE
            </p>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {onlineContacts.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onSelectConversation(person.id)}
                  className="flex flex-col items-center gap-1.5 shrink-0 cursor-pointer group"
                >
                  <div className="relative w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-gold-soft)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)]">
                    {person.initials}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-card-solid)]" />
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

      {/* Header + Filter Micro-Pills + Gold-Bordered + New Thread */}
      <div className="px-3.5 pt-3.5 pb-3 border-b border-[var(--border-specular)] space-y-3 shrink-0">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
            ACTIVE FLOWS
          </span>
          <span className="font-mono text-[10px] text-[var(--text-muted)]">
            {String(filtered.length).padStart(2, "0")}
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {[
            { id: "all", label: "All" },
            { id: "direct", label: "Direct" },
            { id: "groups", label: "Groups" },
            { id: "unread", label: "Unread" },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer border ${
                  active
                    ? "border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] text-[var(--accent-gold)]"
                    : "border-[var(--border-specular)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="w-full py-2 px-3 rounded-xl border border-[var(--border-gold-soft)] text-[var(--accent-gold)] hover:bg-[var(--accent-gold-tint)] text-xs font-medium inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New Thread
        </button>
      </div>

      {/* Translucent Glass Thread Cards */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
        {isLoading ? (
          <SidebarSkeletonRows />
        ) : filtered.length === 0 ? (
          <div className="h-full min-h-56 flex flex-col items-center justify-center p-5 text-center">
            <div className="w-11 h-11 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] flex items-center justify-center mb-3">
              <MessageSquarePlus className="w-5 h-5 text-[var(--accent-gold)]" />
            </div>
            <p className="font-display text-xl text-[var(--text-primary)]">
              No flows yet
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-52">
              Open a direct message or group room with + New Thread.
            </p>
          </div>
        ) : (
          filtered.map((conv) => {
            const isSelected = conv.id === selectedId;
            const hasUnread = conv.unread > 0;
            const isGroup = conv.type === "group";
            const groupChips = isGroup ? (conv.members || []).slice(0, 3) : [];

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={`relative w-full p-3 rounded-xl border flex items-center gap-3 text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? "glass-active-glow"
                    : "border-[var(--border-specular)] bg-[var(--bg-elevated)]/40 hover:bg-[var(--bg-hover)]"
                }`}
              >
                {isSelected && (
                  <span className="absolute left-1 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[var(--accent-gold)] shadow-[0_0_12px_var(--accent-gold)]" />
                )}

                {/* Avatar or Overlapping Group Member Avatars */}
                {isGroup && groupChips.length > 0 ? (
                  <div className="flex items-center shrink-0">
                    {groupChips.map((m, idx) => (
                      <div
                        key={m.id || idx}
                        className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center font-mono text-[9px] font-semibold text-[var(--text-primary)] -ml-2 first:ml-0"
                      >
                        {m.initials}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div
                    className={`relative w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0 ${
                      isSelected
                        ? "border-[var(--border-gold-soft)]"
                        : "border-[var(--border-specular)]"
                    }`}
                  >
                    {conv.initials}
                    {conv.online && !isGroup && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-card-solid)]" />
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
                          : "font-medium text-[var(--text-primary)]"
                      }`}
                    >
                      {conv.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {(isSelected || conv.typing) && <ActiveWaveform />}
                      <span className="font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                        {conv.timestamp}
                      </span>
                    </div>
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
                        <span className="text-[var(--accent-gold)] font-mono text-[11px]">
                          {conv.typingText || "typing..."}
                        </span>
                      ) : (
                        conv.lastMessage || "No messages yet"
                      )}
                    </p>
                    {hasUnread && (
                      <span className="px-1.5 py-0.5 min-w-5 text-center rounded-full bg-[var(--accent-gold)] text-[var(--accent-on-gold)] font-mono text-[10px] font-semibold shrink-0">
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

      {/* Bottom Micro-Status Bar */}
      <div className="px-4 py-2.5 border-t border-[var(--border-specular)] flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-gold)] animate-pulse shadow-[0_0_8px_var(--accent-gold)]" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
            ONLINE • {onlineThreadsCount} ACTIVE
          </span>
        </div>
        <span className="font-mono text-[10px] text-[var(--text-muted)]">
          {conversations.length} TOTAL
        </span>
      </div>
    </aside>
  );
}
