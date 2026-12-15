import { useEffect, useMemo, useState } from "react";
import { searchMessagesRequest, searchUsersRequest } from "../services/chatService";
import { useSocket } from "../context/SocketContext";

export default function SearchModal({
  isOpen,
  onClose,
  conversations,
  onSelectConversation,
  onStartPrivateChat,
}) {
  const { onlineUserIds, hasPresenceSnapshot } = useSocket();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [discoveredUsers, setDiscoveredUsers] = useState([]);
  const [matchedMessages, setMatchedMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(0);
  }, [isOpen, query, filter]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const trimmed = query.trim();

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const shouldSearchUsers = filter === "all" || filter === "people";
        const shouldSearchMessages =
          (filter === "all" || filter === "messages") && trimmed.length > 0;

        const [usersRes, msgsRes] = await Promise.all([
          shouldSearchUsers
            ? searchUsersRequest(trimmed, 12)
            : Promise.resolve({ users: [] }),
          shouldSearchMessages
            ? searchMessagesRequest(trimmed, 12)
            : Promise.resolve({ messages: [] }),
        ]);

        if (!active) return;
        setDiscoveredUsers(usersRes.users || []);
        setMatchedMessages(msgsRes.messages || []);
      } catch {
        if (!active) return;
        setDiscoveredUsers([]);
        setMatchedMessages([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, query, filter]);

  const q = query.trim().toLowerCase();

  const matchedConversations = useMemo(
    () =>
      conversations.filter((c) => {
        if (filter === "people" && c.type !== "private") return false;
        if (filter === "groups" && c.type !== "group") return false;
        if (filter === "messages") return false;
        return !q || c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q);
      }),
    [conversations, filter, q]
  );

  const existingDirectUserIds = useMemo(
    () =>
      new Set(
        conversations
          .filter((c) => c.type === "private" && c.otherUserId)
          .map((c) => c.otherUserId)
      ),
    [conversations]
  );

  const newPeopleResults = useMemo(
    () =>
      filter === "groups" || filter === "messages"
        ? []
        : discoveredUsers.filter((u) => !existingDirectUserIds.has(u.id)),
    [filter, discoveredUsers, existingDirectUserIds]
  );

  const visibleMessages = useMemo(() => matchedMessages.slice(0, 6), [matchedMessages]);

  const flatActions = useMemo(
    () => [
      ...matchedConversations.map((c) => ({ kind: "conv", item: c })),
      ...newPeopleResults.map((u) => ({ kind: "person", item: u })),
      ...visibleMessages.map((m) => ({ kind: "message", item: m })),
    ],
    [matchedConversations, newPeopleResults, visibleMessages]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = async (e) => {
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
        } else if (selected.kind === "person") {
          await onStartPrivateChat?.(selected.item.id);
          onClose();
        } else if (selected.kind === "message") {
          onSelectConversation(selected.item.convId);
          onClose();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, flatActions, activeIndex, onClose, onSelectConversation, onStartPrivateChat]);

  if (!isOpen) return null;

  const highlightMatch = (text, isActive) => {
    if (!q || !text) return text;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = String(text).split(new RegExp(`(${escaped})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === q ? (
        <span
          key={i}
          className={
            isActive
              ? "underline decoration-2 decoration-[var(--signal)] font-semibold"
              : "text-[var(--signal)] font-semibold"
          }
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
      className="fixed inset-0 z-50 bg-[var(--overlay)] flex items-start justify-center pt-0 sm:pt-12 sm:px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search ledger"
        className="w-full max-w-2xl bg-[var(--sheet)] border-b sm:border border-[var(--rule-strong)] sm:rounded-[2px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Newsreader Command Input */}
        <div className="flex items-center gap-3 px-4 sm:px-5 h-14 border-b border-[var(--rule)]">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] font-semibold shrink-0">
            ⌘K
          </span>
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search people, groups, messages, or files…"
            className="w-full bg-transparent font-serif-ledger text-xl sm:text-2xl text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="font-mono text-[10px] uppercase tracking-[0.08em] px-1.5 py-0.5 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] cursor-pointer shrink-0 transition-colors"
          >
            ESC
          </button>
        </div>

        {/* Underline Filter Bar */}
        <div className="flex items-center gap-5 px-4 sm:px-5 py-2 border-b border-[var(--rule)] bg-[var(--paper)]">
          {["all", "people", "groups", "messages"].map((tab) => {
            const active = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`py-0.5 font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--ink)] text-[var(--ink)] font-semibold"
                    : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Ledger Result Lines */}
        <div className="max-h-[60dvh] sm:max-h-96 overflow-y-auto divide-y divide-[var(--rule)]">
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
                className={`w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                  isActive
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "hover:bg-[var(--paper)] text-[var(--ink)]"
                }`}
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.08em] shrink-0 ${
                      isActive ? "text-[var(--paper)] opacity-80" : "text-[var(--ink-2)]"
                    }`}
                  >
                    [THREAD]
                  </span>
                  <span
                    title={c.name}
                    className="font-serif-ledger text-[17px] truncate"
                  >
                    {highlightMatch(c.name, isActive)}
                  </span>
                  {c.handle && (
                    <span
                      className={`hidden sm:inline font-mono text-[10px] uppercase truncate ${
                        isActive ? "text-[var(--paper)] opacity-75" : "text-[var(--ink-2)]"
                      }`}
                    >
                      {c.handle}
                    </span>
                  )}
                </div>
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.08em] shrink-0 ${
                    isActive ? "text-[var(--paper)]" : "text-[var(--ink-2)]"
                  }`}
                >
                  OPEN ↵
                </span>
              </button>
            );
          })}

          {newPeopleResults.map((person) => {
            const idx = runningIdx++;
            const isActive = idx === activeIndex;
            const isOnline = hasPresenceSnapshot
              ? onlineUserIds.has(person.id)
              : person.presence === "online";
            return (
              <button
                key={person.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={async () => {
                  await onStartPrivateChat?.(person.id);
                  onClose();
                }}
                className={`w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                  isActive
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "hover:bg-[var(--paper)] text-[var(--ink)]"
                }`}
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.08em] shrink-0 ${
                      isActive ? "text-[var(--paper)] opacity-80" : "text-[var(--ink-2)]"
                    }`}
                  >
                    [THREAD]
                  </span>
                  <span
                    title={person.name}
                    className="font-serif-ledger text-[17px] truncate"
                  >
                    {highlightMatch(person.name, isActive)}
                  </span>
                  <span
                    className={`font-mono text-[10px] uppercase truncate ${
                      isActive ? "text-[var(--paper)] opacity-75" : "text-[var(--ink-2)]"
                    }`}
                  >
                    {highlightMatch(person.handle, isActive)}
                    {isOnline ? " · LIT" : ""}
                  </span>
                </div>
                <span
                  className={`font-mono text-[10px] uppercase tracking-[0.08em] shrink-0 ${
                    isActive ? "text-[var(--paper)]" : "text-[var(--signal)]"
                  }`}
                >
                  OPEN ↵
                </span>
              </button>
            );
          })}

          {visibleMessages.map((m) => {
            const idx = runningIdx++;
            const isActive = idx === activeIndex;
            const hasAttachment = Boolean(m.attachment?.name);
            const tag = hasAttachment ? "[FILE]" : "[MESSAGE]";
            const summaryText = hasAttachment
              ? m.attachment.name
              : m.content;

            return (
              <button
                key={m.id}
                type="button"
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => {
                  onSelectConversation(m.convId);
                  onClose();
                }}
                className={`w-full px-4 sm:px-5 py-2.5 flex items-baseline justify-between gap-3 text-left cursor-pointer transition-colors ${
                  isActive
                    ? "bg-[var(--ink)] text-[var(--paper)]"
                    : "hover:bg-[var(--paper)] text-[var(--ink)]"
                }`}
              >
                <div className="flex items-baseline gap-3 min-w-0">
                  <span
                    className={`font-mono text-[10px] uppercase tracking-[0.08em] shrink-0 ${
                      isActive ? "text-[var(--paper)] opacity-80" : "text-[var(--ink-2)]"
                    }`}
                  >
                    {tag}
                  </span>
                  <div className="min-w-0">
                    <p className="font-serif-ledger text-[16px] truncate">
                      {highlightMatch(summaryText, isActive)}
                    </p>
                    <p
                      className={`font-mono text-[10px] uppercase truncate ${
                        isActive ? "text-[var(--paper)] opacity-75" : "text-[var(--ink-2)]"
                      }`}
                    >
                      {m.senderName} IN {m.convName}
                    </p>
                  </div>
                </div>
                <span
                  className={`font-mono text-[10px] uppercase tabular-nums shrink-0 ${
                    isActive ? "text-[var(--paper)] opacity-80" : "text-[var(--ink-2)]"
                  }`}
                >
                  {m.timestamp}
                </span>
              </button>
            );
          })}

          {!hasAnyResults && (
            <div className="px-4 sm:px-5 py-8 text-left space-y-1">
              <p className="font-serif-ledger italic text-[17px] text-[var(--ink)]">
                {loading ? "Scanning ledger…" : "No matching records found."}
              </p>
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                ADJUST FILTER OR SEARCH BY @USERNAME.
              </p>
            </div>
          )}
        </div>

        {/* Bottom 1px-Bordered Keycap Hints */}
        <div className="hidden sm:flex items-center justify-between px-5 py-2.5 border-t border-[var(--rule)] bg-[var(--paper)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="px-1.5 py-0.5 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] mr-1.5">
                ↑↓
              </kbd>
              NAVIGATE
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] mr-1.5">
                ↵
              </kbd>
              OPEN
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] mr-1.5">
                ESC
              </kbd>
              CLOSE
            </span>
          </div>
          <span>LUMIO LEDGER SEARCH</span>
        </div>
      </div>
    </div>
  );
}
