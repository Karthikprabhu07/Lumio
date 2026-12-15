import { Plus, Search, MessageSquarePlus } from "lucide-react";

function SidebarSkeletonRows() {
  return (
    <div className="divide-y divide-[var(--divider)]">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="px-3.5 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-md skeleton-shimmer shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="h-3.5 w-28 rounded-sm skeleton-shimmer" />
              <div className="h-2.5 w-10 rounded-sm skeleton-shimmer" />
            </div>
            <div className="h-3 w-44 rounded-sm skeleton-shimmer" />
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
  const onlineThreadsCount = conversations.filter((c) => c.online).length;
  const activeFilterLabel =
    filter === "direct"
      ? "DIRECT"
      : filter === "groups"
        ? "GROUPS"
        : filter === "unread"
          ? "UNREAD"
          : "THREADS";

  return (
    <aside className="w-full bg-[var(--surface)] flex flex-col h-full overflow-hidden shrink-0 transition-colors duration-200">
      {/* Mobile Quick Search + Active Contacts + Filter Strip */}
      <div className="md:hidden px-3.5 pt-3 pb-2.5 border-b border-[var(--border)] space-y-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full h-9 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex items-center justify-between text-xs text-[var(--ink-muted)] cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[var(--slate-accent)]" />
            <span>Search entries, contacts…</span>
          </span>
          <kbd className="font-mono text-[10px]">⌘K</kbd>
        </button>

        {onlineContacts.length > 0 && (
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-2">
              ACTIVE • {onlineContacts.length}
            </p>
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {onlineContacts.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onSelectConversation(person.id)}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                >
                  <div className="relative w-9 h-9 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--ink)]">
                    {person.initials}
                    <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-[1px] bg-[var(--matcha)] ring-1 ring-[var(--surface)]" />
                  </div>
                  <span className="text-[11px] text-[var(--ink-muted)] truncate max-w-14">
                    {person.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1.5 overflow-x-auto">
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
                className={`px-2.5 py-1 rounded-sm font-mono text-[10px] uppercase tracking-wider border transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--seal)] text-[var(--seal)] bg-[var(--seal-tint)] font-semibold"
                    : "border-[var(--border)] bg-[var(--elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table of Contents Header + Full-Width "+ New Entry" */}
      <div className="px-3.5 py-3 border-b border-[var(--border)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            INDEX // {activeFilterLabel}
          </span>
          <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
            {String(filtered.length).padStart(2, "0")}
          </span>
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="w-full py-2 px-3 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--seal)] hover:text-[var(--seal)] text-xs font-medium text-[var(--ink)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> New Entry
        </button>
      </div>

      {/* 1px Hairline-Separated Entries */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--divider)]">
        {isLoading ? (
          <SidebarSkeletonRows />
        ) : filtered.length === 0 ? (
          <div className="p-6 text-left space-y-2">
            <div className="w-9 h-9 rounded-md border border-[var(--border)] bg-[var(--elevated)] flex items-center justify-center">
              <MessageSquarePlus className="w-4 h-4 text-[var(--seal)]" />
            </div>
            <p className="font-display text-lg text-[var(--ink)]">No notebook entries</p>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Start a private note thread or channel using + New Entry above.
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
                className={`relative w-full px-3.5 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[var(--elevated)] border-l-[3px] border-l-[var(--seal)] pl-[11px]"
                    : "hover:bg-[var(--hover-surface)]/65"
                }`}
              >
                {isGroup && groupChips.length > 0 ? (
                  <div className="flex items-center shrink-0">
                    {groupChips.map((m, idx) => (
                      <div
                        key={m.id || idx}
                        className="w-7 h-7 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex items-center justify-center font-mono text-[9px] font-semibold text-[var(--ink)] -ml-2 first:ml-0"
                      >
                        {m.initials}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="relative w-10 h-10 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--ink)] shrink-0">
                    {conv.initials}
                    {conv.online && !isGroup && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-[2px] bg-[var(--matcha)] ring-1 ring-[var(--surface)]" />
                    )}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      title={conv.name}
                      className={`text-sm truncate ${
                        hasUnread
                          ? "font-bold text-[var(--ink)]"
                          : "font-semibold text-[var(--ink)]"
                      }`}
                    >
                      {conv.name}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums shrink-0">
                      {conv.timestamp}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p
                      className={`text-xs truncate ${
                        hasUnread
                          ? "font-medium text-[var(--ink)]"
                          : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {conv.typing ? (
                        <span className="text-[var(--seal)] font-mono text-[11px]">
                          {conv.typingText || "typing..."}
                        </span>
                      ) : (
                        conv.lastMessage || "Empty entry"
                      )}
                    </p>
                    {hasUnread && (
                      <span className="hanko-seal bg-[var(--seal-tint)] px-1.5 py-0.5 rounded-sm text-[10px] font-semibold shrink-0">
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

      {/* Matcha Online Footer Strip */}
      <div className="px-3.5 py-2.5 border-t border-[var(--border)] flex items-center justify-between shrink-0 bg-[var(--surface)]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-[1px] bg-[var(--matcha)]" />
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
            ONLINE • {onlineThreadsCount} ACTIVE
          </span>
        </div>
        <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
          {conversations.length} TOTAL
        </span>
      </div>
    </aside>
  );
}
