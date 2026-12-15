import { useEffect, useMemo, useState } from "react";
import { Search, ArrowRight, X, MessageSquare, Users } from "lucide-react";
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
          shouldSearchUsers ? searchUsersRequest(trimmed, 12) : Promise.resolve({ users: [] }),
          shouldSearchMessages ? searchMessagesRequest(trimmed, 12) : Promise.resolve({ messages: [] }),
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

  const highlightMatch = (text) => {
    if (!q || !text) return text;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = String(text).split(new RegExp(`(${escaped})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === q ? (
        <span key={i} className="text-[var(--accent-gold)] font-semibold">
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
      className="fixed inset-0 z-50 bg-[var(--backdrop-overlay)] backdrop-blur-sm flex items-start justify-center pt-14 sm:pt-22 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search command palette"
        className="w-full max-w-xl glass-panel glass-border-top overflow-hidden animate-msg-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Command Input */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-[var(--border-specular)]">
          <Search className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search threads, people, or files..."
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="hidden sm:inline-flex font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-specular)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            ESC
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="sm:hidden p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Micro-Pills */}
        <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-[var(--border-specular)] bg-[var(--bg-elevated)]/45">
          {["all", "people", "groups", "messages"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-2.5 py-1 rounded-full font-mono text-[10px] uppercase border transition cursor-pointer ${
                filter === tab
                  ? "border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] text-[var(--accent-gold)] font-semibold"
                  : "border-[var(--border-specular)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border-specular)]">
          {matchedConversations.length > 0 && (
            <div className="p-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] px-2 mb-1.5">
                Active Flows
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
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left border transition cursor-pointer group ${
                        isActive
                          ? "glass-active-glow"
                          : "border-transparent hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0">
                          {c.type === "group" ? (
                            <Users className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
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
                      <span className="flex items-center gap-1 font-mono text-[10px] text-[var(--text-secondary)] group-hover:text-[var(--accent-gold)] uppercase">
                        Open <ArrowRight className="w-3 h-3" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {newPeopleResults.length > 0 && (
            <div className="p-2.5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] px-2 mb-1.5">
                Directory People
              </p>
              <div className="space-y-1">
                {newPeopleResults.map((person) => {
                  const idx = runningIdx++;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={person.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={async () => {
                        await onStartPrivateChat?.(person.id);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-left border transition cursor-pointer group ${
                        isActive
                          ? "glass-active-glow"
                          : "border-transparent hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-8 h-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0">
                          {person.initials}
                          {(hasPresenceSnapshot
                            ? onlineUserIds.has(person.id)
                            : person.presence === "online") && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-card-solid)]" />
                          )}
                        </div>
                        <div className="truncate">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {highlightMatch(person.name)}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--text-secondary)] uppercase">
                            {highlightMatch(person.handle)}
                          </p>
                        </div>
                      </div>
                      <span className="flex items-center gap-1 font-mono text-[10px] text-[var(--accent-gold)] uppercase">
                        Start Flow <ArrowRight className="w-3 h-3" />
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
                      className={`w-full flex items-start justify-between gap-3 px-3 py-2 rounded-xl text-left border transition cursor-pointer ${
                        isActive
                          ? "glass-active-glow"
                          : "border-transparent hover:bg-[var(--bg-hover)]"
                      }`}
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <MessageSquare className="w-3.5 h-3.5 text-[var(--accent-gold)] mt-1 shrink-0" />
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
                        {m.timestamp}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!hasAnyResults && (
            <p className="p-10 text-center text-xs font-mono uppercase text-[var(--text-secondary)]">
              {loading ? "Searching..." : "No matching records found"}
            </p>
          )}
        </div>

        {/* Keycap Shortcuts */}
        <div className="hidden sm:flex items-center justify-between px-4 py-2 border-t border-[var(--border-specular)] bg-[var(--bg-elevated)]/45 font-mono text-[10px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-4">
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-canvas)]/60 border border-[var(--border-specular)] mr-1">
                ↑↓
              </kbd>
              Navigate
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-canvas)]/60 border border-[var(--border-specular)] mr-1">
                ↵
              </kbd>
              Open
            </span>
            <span>
              <kbd className="px-1.5 py-0.5 rounded bg-[var(--bg-canvas)]/60 border border-[var(--border-specular)] mr-1">
                ESC
              </kbd>
              Close
            </span>
          </div>
          <span className="uppercase text-[var(--accent-gold)]">LUMIO COMMAND</span>
        </div>
      </div>
    </div>
  );
}
