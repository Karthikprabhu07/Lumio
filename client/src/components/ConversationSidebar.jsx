function SidebarSkeletonRows() {
  return (
    <div className="divide-y divide-[var(--rule)]">
      {Array.from({ length: 6 }).map((_, idx) => (
        <div key={idx} className="px-4 py-3.5 flex items-start gap-3">
          <div className="w-2.5 h-2.5 mt-2 skeleton-rule shrink-0" />
          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="h-4 w-32 skeleton-rule" />
              <div className="h-2.5 w-10 skeleton-rule" />
            </div>
            <div className="h-3 w-44 skeleton-rule" />
          </div>
        </div>
      ))}
    </div>
  );
}

function PresenceCircle({ lit }) {
  return (
    <svg viewBox="0 0 10 10" className="w-2 h-2 shrink-0" aria-hidden="true">
      <circle
        cx="5"
        cy="5"
        r="3.75"
        fill={lit ? "var(--signal)" : "none"}
        stroke={lit ? "var(--signal)" : "var(--ink-2)"}
        strokeWidth="1.25"
      />
    </svg>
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
  const counts = {
    all: conversations.length,
    direct: conversations.filter((c) => c.type === "private").length,
    groups: conversations.filter((c) => c.type === "group").length,
    unread: conversations.filter((c) => c.unread > 0).length,
  };

  const filtered = conversations.filter((conv) => {
    if (filter === "direct") return conv.type === "private";
    if (filter === "groups") return conv.type === "group";
    if (filter === "unread") return conv.unread > 0;
    return true;
  });

  const onlineContacts = conversations.filter((c) => c.type === "private" && c.online);
  const totalOnlineThreads = conversations.filter((c) => c.online).length;

  return (
    <aside className="w-full md:w-[300px] bg-[var(--paper)] flex flex-col h-full overflow-hidden shrink-0">
      {/* Mobile Quick Search Line + Online Contacts Strip */}
      <div className="md:hidden px-4 pt-3 pb-2 border-b border-[var(--rule)] space-y-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="w-full h-9 border-b border-[var(--rule-strong)] flex items-center justify-between text-left cursor-pointer"
        >
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
            SEARCH LEDGER…
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink)]">
            ⌘K
          </span>
        </button>

        {onlineContacts.length > 0 && (
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-2">
              LIT NOW ({onlineContacts.length})
            </p>
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {onlineContacts.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onSelectConversation(person.id)}
                  className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                >
                  <div className="relative w-9 h-9 rounded-[2px] bg-[var(--sheet)] border border-[var(--rule-strong)] flex items-center justify-center font-mono text-[11px] font-medium text-[var(--ink)]">
                    {person.initials}
                    <span className="absolute -top-1 -right-1">
                      <PresenceCircle lit />
                    </span>
                  </div>
                  <span className="font-mono text-[10px] uppercase text-[var(--ink-2)] truncate max-w-14">
                    {person.name.split(" ")[0]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Masthead Index Header */}
      <div className="px-4 py-2.5 border-b border-[var(--rule)] flex items-center justify-between shrink-0">
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--ink)]">
          INDEX
        </span>
        <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
          {String(filtered.length).padStart(2, "0")} FILED
        </span>
      </div>

      {/* Text Filter Tabs with Live Counts + Full-Width New Thread CTA */}
      <div className="px-4 py-2.5 border-b border-[var(--rule)] space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2 overflow-x-auto">
          {[
            { id: "all", label: "All", count: counts.all },
            { id: "direct", label: "Direct", count: counts.direct },
            { id: "groups", label: "Groups", count: counts.groups },
            { id: "unread", label: "Unread", count: counts.unread },
          ].map((tab) => {
            const isActive = filter === tab.id;
            const highlightUnread = tab.id === "unread" && tab.count > 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onFilterChange(tab.id)}
                className={`pb-1 font-mono text-[10px] uppercase tracking-[0.06em] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "border-[var(--ink)] text-[var(--ink)] font-semibold"
                    : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {tab.label}{" "}
                <span className={highlightUnread ? "text-[var(--signal)]" : ""}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onNewChat}
          className="w-full px-3 py-1.5 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] font-mono text-[11px] uppercase tracking-[0.08em] flex items-center justify-between transition-colors cursor-pointer"
        >
          <span>NEW THREAD</span>
          <span>+</span>
        </button>
      </div>

      {/* Hairline-Separated Conversation Rows */}
      <div className="flex-1 overflow-y-auto divide-y divide-[var(--rule)]">
        {isLoading ? (
          <SidebarSkeletonRows />
        ) : filtered.length === 0 ? (
          <div className="p-5 space-y-2 text-left">
            <p className="font-serif-ledger italic text-[17px] leading-snug text-[var(--ink)]">
              No correspondence filed under this filter.
            </p>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              PRESS NEW THREAD + ABOVE TO BEGIN.
            </p>
          </div>
        ) : (
          filtered.map((conv) => {
            const isSelected = conv.id === selectedId;
            const hasUnread = conv.unread > 0;
            const isGroup = conv.type === "group";
            const groupChips = isGroup
              ? (conv.members || []).slice(0, 3)
              : [];

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => onSelectConversation(conv.id)}
                className={`relative w-full px-4 py-3 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-[var(--sheet)] border-l-[3px] border-l-[var(--signal)] pl-[13px]"
                    : "hover:bg-[var(--sheet)]/60"
                }`}
              >
                {/* Left Presence Circle or Overlapping Group Initials */}
                <div className="pt-1.5 shrink-0">
                  {isGroup ? (
                    <div className="flex items-center">
                      {groupChips.length > 0 ? (
                        groupChips.map((m, idx) => (
                          <span
                            key={m.id || idx}
                            className="w-5 h-5 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] flex items-center justify-center font-mono text-[9px] uppercase text-[var(--ink)] -ml-1.5 first:ml-0"
                          >
                            {m.initials}
                          </span>
                        ))
                      ) : (
                        <span className="w-6 h-6 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] flex items-center justify-center font-mono text-[9px] uppercase text-[var(--ink)]">
                          {conv.initials}
                        </span>
                      )}
                    </div>
                  ) : (
                    <PresenceCircle lit={Boolean(conv.online)} />
                  )}
                </div>

                {/* Name + One-line Preview + Time + Unread Square */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      title={conv.name}
                      className={`font-serif-ledger text-[17px] leading-snug truncate ${
                        hasUnread
                          ? "font-semibold text-[var(--ink)]"
                          : "font-normal text-[var(--ink)]"
                      }`}
                    >
                      {conv.name}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink-2)] shrink-0">
                      {conv.timestamp}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p
                      className={`text-[13px] leading-snug truncate ${
                        hasUnread
                          ? "text-[var(--ink)] font-medium"
                          : "text-[var(--ink-2)]"
                      }`}
                    >
                      {conv.typing ? (
                        <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--signal)]">
                          WRITING<span className="animate-caret-blink">▌</span>
                        </span>
                      ) : (
                        conv.lastMessage || "No messages yet"
                      )}
                    </p>
                    {hasUnread && (
                      <span className="min-w-5 h-5 px-1 rounded-[2px] bg-[var(--signal)] text-[var(--signal-ink)] font-mono text-[10px] font-medium flex items-center justify-center shrink-0">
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

      {/* Index Footer Rule */}
      <div className="px-4 py-2 border-t border-[var(--rule)] flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] shrink-0">
        <span>{totalOnlineThreads} ONLINE</span>
        <span>{conversations.length} TOTAL</span>
      </div>
    </aside>
  );
}
