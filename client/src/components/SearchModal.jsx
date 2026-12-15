import { useEffect, useState } from "react";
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

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const trimmed = query.trim();

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const shouldSearchUsers = filter === "all" || filter === "people";
        const shouldSearchMessages = (filter === "all" || filter === "messages") && trimmed.length > 0;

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

  if (!isOpen) return null;

  const q = query.trim().toLowerCase();

  const matchedConversations = conversations.filter((c) => {
    if (filter === "people" && c.type !== "private") return false;
    if (filter === "groups" && c.type !== "group") return false;
    if (filter === "messages") return false;
    return !q || c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q);
  });

  const existingDirectUserIds = new Set(
    conversations
      .filter((c) => c.type === "private" && c.otherUserId)
      .map((c) => c.otherUserId)
  );

  const newPeopleResults =
    filter === "groups" || filter === "messages"
      ? []
      : discoveredUsers.filter((u) => !existingDirectUserIds.has(u.id));

  const highlightMatch = (text) => {
    if (!q || !text) return text;
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const parts = String(text).split(new RegExp(`(${escaped})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === q ? (
        <span key={i} className="text-[#FF5722] font-semibold">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  const hasAnyResults =
    matchedConversations.length > 0 ||
    newPeopleResults.length > 0 ||
    matchedMessages.length > 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[#161614] border border-[#282825] rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Input */}
        <div className="flex items-center gap-3 px-4 h-14 border-b border-[#282825]">
          <Search className="w-4 h-4 text-[#8E8D86] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search people, groups, or messages..."
            className="w-full bg-transparent text-sm text-[#F4F1EA] placeholder:text-[#8E8D86] focus:outline-none"
          />
          <button
            onClick={onClose}
            className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0F0F0E] border border-[#282825] text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            ESC
          </button>
          <button onClick={onClose} className="sm:hidden text-[#8E8D86]">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#282825] bg-[#0F0F0E]/60">
          {["all", "people", "groups", "messages"].map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-2.5 py-1 rounded-lg font-mono text-[11px] uppercase transition cursor-pointer ${
                filter === tab
                  ? "bg-[#F4F1EA] text-[#111110] font-semibold"
                  : "text-[#8E8D86] hover:text-[#F4F1EA] bg-[#161614] border border-[#282825]"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto divide-y divide-[#282825]">
          {matchedConversations.length > 0 && (
            <div className="p-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] px-2 mb-2">
                Active Chats & Groups
              </p>
              <div className="space-y-1">
                {matchedConversations.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => {
                      onSelectConversation(c.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#1E1E1B] text-left transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-[10px] bg-[#0F0F0E] border border-[#282825] flex items-center justify-center font-mono text-xs text-[#F4F1EA] shrink-0">
                        {c.type === "group" ? <Users className="w-3.5 h-3.5" /> : c.initials}
                      </div>
                      <div className="truncate">
                        <p className="text-sm font-medium text-[#F4F1EA] truncate">
                          {highlightMatch(c.name)}
                        </p>
                        <p className="font-mono text-[10px] text-[#8E8D86] uppercase">
                          {c.handle}
                        </p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 font-mono text-[10px] text-[#8E8D86] group-hover:text-[#F4F1EA] uppercase">
                      Open <ArrowRight className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {newPeopleResults.length > 0 && (
            <div className="p-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] px-2 mb-2">
                Directory People
              </p>
              <div className="space-y-1">
                {newPeopleResults.map((person) => (
                  <button
                    key={person.id}
                    onClick={async () => {
                      await onStartPrivateChat?.(person.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg hover:bg-[#1E1E1B] text-left transition cursor-pointer group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-8 h-8 rounded-[10px] bg-[#0F0F0E] border border-[#282825] flex items-center justify-center font-mono text-xs text-[#F4F1EA] shrink-0">
                        {person.initials}
                        {(hasPresenceSnapshot ? onlineUserIds.has(person.id) : person.presence === "online") && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#22C55E] ring-2 ring-[#161614]" />
                        )}
                      </div>
                      <div className="truncate">
                        <p className="text-sm font-medium text-[#F4F1EA] truncate">
                          {highlightMatch(person.name)}
                        </p>
                        <p className="font-mono text-[10px] text-[#8E8D86] uppercase">
                          {highlightMatch(person.handle)}
                        </p>
                      </div>
                    </div>
                    <span className="flex items-center gap-1 font-mono text-[10px] text-[#FF5722] uppercase">
                      Start Chat <ArrowRight className="w-3 h-3" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedMessages.length > 0 && (
            <div className="p-3">
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] px-2 mb-2">
                Messages
              </p>
              <div className="space-y-1">
                {matchedMessages.slice(0, 6).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => {
                      onSelectConversation(m.convId);
                      onClose();
                    }}
                    className="w-full flex items-start justify-between gap-3 px-2.5 py-2 rounded-lg hover:bg-[#1E1E1B] text-left transition cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <MessageSquare className="w-3.5 h-3.5 text-[#8E8D86] mt-1 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F4F1EA]">
                          {m.senderName}{" "}
                          <span className="text-[#8E8D86] font-normal">in {m.convName}</span>
                        </p>
                        <p className="text-xs text-[#8E8D86] truncate mt-0.5">
                          {highlightMatch(m.content)}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-[#8E8D86] shrink-0">
                      {m.timestamp}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!hasAnyResults && (
            <p className="p-10 text-center text-xs font-mono uppercase text-[#8E8D86]">
              {loading ? "Searching..." : "No matching records found"}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
