import { useEffect, useMemo, useState } from "react";
import { Search, ArrowRight, X, MessageSquare, Users } from "lucide-react";
import { UNDECRYPTABLE_FALLBACK } from "../utils/cryptoEngine";
import { formatMessageTime } from "../utils/formatTime";

export default function SearchModal({
  isOpen,
  onClose,
  conversations,
  messagesMap = {},
  onSelectConversation,
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(0);
  }, [isOpen, query, filter]);

  const q = query.trim().toLowerCase();

  const matchedConversations = useMemo(
    () =>
      conversations.filter((c) => {
        if (filter === "chats" && c.type !== "private") return false;
        if (filter === "groups" && c.type !== "group") return false;
        if (filter === "messages") return false;
        return !q || c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q);
      }),
    [conversations, filter, q]
  );

  const visibleMessages = useMemo(() => {
    if (!q || (filter !== "all" && filter !== "messages")) return [];

    const convNameById = new Map(conversations.map((c) => [c.id, c.name]));
    const matches = [];

    for (const [convId, msgs] of Object.entries(messagesMap || {})) {
      if (!Array.isArray(msgs)) continue;
      const convName = convNameById.get(convId) || "Chat";
      for (const m of msgs) {
        if (!m) continue;
        const text =
          m.content && m.content !== UNDECRYPTABLE_FALLBACK ? m.content : "";
        const fileName = m.attachment?.name || "";
        if (
          text.toLowerCase().includes(q) ||
          fileName.toLowerCase().includes(q)
        ) {
          matches.push({
            ...m,
            convId,
            convName,
          });
        }
      }
    }

    matches.sort(
      (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    );
    return matches.slice(0, 8);
  }, [messagesMap, conversations, filter, q]);

  const flatActions = useMemo(
    () => [
      ...matchedConversations.map((c) => ({ kind: "conv", item: c })),
      ...visibleMessages.map((m) => ({ kind: "message", item: m })),
    ],
    [matchedConversations, visibleMessages]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "ArrowDown" && flatActions.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % flatActions.length);
      } else if (e.key === "ArrowUp" && flatActions.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + flatActions.length) % flatActions.length);
      } else if (e.key === "Enter" && flatActions[activeIndex]) {
        e.preventDefault();
        const selected = flatActions[activeIndex];
        if (selected.kind === "conv") {
          onSelectConversation(selected.item.id);
          onClose();
        } else if (selected.kind === "message") {
          onSelectConversation(selected.item.convId);
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, flatActions, activeIndex, onClose, onSelectConversation]);

  if (!isOpen) return null;

  const highlightMatch = (text) => {
    if (!q || !text) return text;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = String(text).split(new RegExp(`(${escaped})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === q ? (
        <span
          key={i}
          className="text-[var(--text-primary)] underline decoration-[var(--text-secondary)] font-semibold"
        >
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const hasAnyResults = flatActions.length > 0;
  let runningIdx = 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--overlay)] backdrop-blur-sm flex items-stretch md:items-start justify-center pt-0 md:pt-20 px-0 md:px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search existing chats and messages"
        className="w-full h-full md:h-auto md:max-w-xl quartz-panel md:quartz-chamfer rounded-none md:rounded-xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] md:p-0 flex flex-col overflow-hidden animate-msg-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Command Input */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-[var(--bevel-bottom)] shrink-0">
          <Search className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your chats and messages..."
            className="w-full bg-transparent text-base md:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ESC
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="sm:hidden min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Bar */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-[var(--bevel-bottom)] bg-[var(--elevated)]/55 shrink-0">
          {["all", "chats", "groups", "messages"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[36px] md:min-h-0 px-3 md:px-2.5 py-1.5 md:py-1 rounded-lg font-mono text-[11px] md:text-[10px] uppercase transition cursor-pointer ${
                filter === tab
                  ? "bg-[var(--action-bg)] text-[var(--action-ink)] font-semibold"
                  : "bg-[var(--panel-solid)] border border-[var(--bevel-bottom)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="flex-1 md:flex-none md:max-h-80 overflow-y-auto divide-y divide-[var(--bevel-bottom)]">
          {matchedConversations.length > 0 && (
            <div className="p-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] px-2 mb-1.5">
                Chats
              </p>
              <div className="space-y-1">
                {matchedConversations.map((c) => {
                  const idx = runningIdx++;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelectConversation(c.id);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-left border transition cursor-pointer group ${
                        isActive
                          ? "quartz-facet bg-[var(--hover-surface)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)]"
                          : "border-transparent hover:bg-[var(--hover-surface)]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-[var(--elevated)] border border-[var(--bevel-top)] flex items-center justify-center font-mono text-xs font-medium text-[var(--text-primary)] shrink-0">
                          {c.type === "group" ? (
                            <Users className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                          ) : (
                            c.initials
                          )}
                        </div>
                        <div className="truncate">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {highlightMatch(c.name)}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--text-secondary)] uppercase">
                            {c.handle}
                          </p>
                        </div>
                      </div>
                      <span className="flex items-center gap-1 font-mono text-[10px] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] uppercase">
                        Open <ArrowRight className="w-3 h-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {visibleMessages.length > 0 && (
            <div className="p-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] px-2 mb-1.5">
                Messages
              </p>
              <div className="space-y-1">
                {visibleMessages.map((m) => {
                  const idx = runningIdx++;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelectConversation(m.convId);
                        onClose();
                      }}
                      className={`w-full flex items-start justify-between gap-3 px-3 py-2 rounded-lg text-left border transition cursor-pointer ${
                        isActive
                          ? "quartz-facet bg-[var(--hover-surface)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)]"
                          : "border-transparent hover:bg-[var(--hover-surface)]"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <MessageSquare className="w-3.5 h-3.5 text-[var(--text-secondary)] mt-1 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--text-primary)]">
                            {m.senderName}{" "}
                            <span className="text-[var(--text-secondary)] font-normal">
                              in {m.convName}
                            </span>
                          </p>
                          <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                            {highlightMatch(m.content || m.attachment?.name || "")}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                        {m.createdAt
                          ? formatMessageTime(m.createdAt, m.timestamp)
                          : m.timestamp}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!hasAnyResults && (
            <p className="p-10 text-center text-xs font-mono uppercase text-[var(--text-secondary)]">
              No matching chats or loaded messages
            </p>
          )}
        </div>

        {/* Keyboard Shortcut Bar */}
        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-[var(--bevel-bottom)] bg-[var(--elevated)]/55 font-mono text-[10px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel-solid)] border border-[var(--bevel-top)] mr-1">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel-solid)] border border-[var(--bevel-top)] mr-1">
                ↵
              </kbd>
              Open
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--panel-solid)] border border-[var(--bevel-top)] mr-1">
                ESC
              </kbd>
              Close
            </span>
          </div>
          <span className="uppercase text-[var(--text-primary)]">LUMIO SEARCH</span>
        </div>
      </div>
    </div>
  );
}
