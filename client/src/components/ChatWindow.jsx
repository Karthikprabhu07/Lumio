import { useEffect, useState } from "react";
import { ArrowLeft, Search, PanelRight, Plus, X } from "lucide-react";
import MessageBubble from "./MessageBubble";
import MessageComposer from "./MessageComposer";
import { getMessagesRequest } from "../services/chatService";

function formatTimelineDateBadge(messages) {
  const reference = messages?.[0]?.createdAt ? new Date(messages[0].createdAt) : new Date();
  if (Number.isNaN(reference.getTime())) return "TODAY";

  const now = new Date();
  const isToday =
    reference.getFullYear() === now.getFullYear() &&
    reference.getMonth() === now.getMonth() &&
    reference.getDate() === now.getDate();

  const formatted = reference
    .toLocaleDateString([], { month: "short", day: "2-digit" })
    .toUpperCase();

  return isToday ? `TODAY • ${formatted}` : formatted;
}

export default function ChatWindow({
  conversation,
  messages,
  currentUserId,
  isLoadingMessages = false,
  hasMore = false,
  replyingTo,
  editingMessage,
  onReply,
  onEdit,
  onDelete,
  onCancelContext,
  onSendMessage,
  onTyping,
  onStopTyping,
  onLoadOlder,
  onBackMobile,
  onToggleInfo,
  onInviteMember,
}) {
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    setSearchBarOpen(false);
    setSearchQuery("");
    setSearchResults(null);
  }, [conversation?.id]);

  useEffect(() => {
    if (!searchBarOpen || !conversation?.id) return;
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await getMessagesRequest(conversation.id, { q: trimmed, limit: 50 });
        if (active) setSearchResults(data.messages || []);
      } catch {
        if (active) setSearchResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 200);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchBarOpen, searchQuery, conversation?.id]);

  if (!conversation) {
    return (
      <section className="flex-1 flex flex-col items-center justify-center bg-[#0F0F0E] p-8 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-[#8E8D86]">
          Select or start a conversation to begin
        </p>
      </section>
    );
  }

  const isGroup = conversation.type === "group";
  const displayedMessages = searchResults !== null ? searchResults : messages;
  const dateBadge = formatTimelineDateBadge(displayedMessages);

  return (
    <section className="flex-1 flex flex-col h-full bg-[#0F0F0E] min-w-0">
      {/* Minimal Chat Header */}
      <div className="h-14 px-4 border-b border-[#282825] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onBackMobile}
            aria-label="Back to inbox"
            className="md:hidden p-1.5 -ml-1 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="relative w-9 h-9 rounded-[10px] bg-[#161614] border border-[#282825] flex items-center justify-center font-mono text-xs font-semibold text-[#F4F1EA] shrink-0">
            {conversation.initials}
            {!isGroup && conversation.online && (
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-2 ring-[#0F0F0E]" />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#F4F1EA] truncate">
              {conversation.name}
            </h2>
            <p className="font-mono text-[10px] uppercase tracking-wide text-[#8E8D86] truncate">
              {isGroup
                ? conversation.handle
                : conversation.online
                  ? "ONLINE • ACTIVE NOW"
                  : conversation.handle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isGroup && (
            <button
              onClick={onInviteMember || onToggleInfo}
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#161614] border border-[#282825] hover:border-[#3A3A35] text-xs font-medium text-[#F4F1EA] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Invite
            </button>
          )}
          <button
            onClick={() => {
              setSearchBarOpen((prev) => {
                if (prev) {
                  setSearchQuery("");
                  setSearchResults(null);
                }
                return !prev;
              });
            }}
            title="Search in conversation"
            className={`p-2 rounded-lg transition cursor-pointer ${
              searchBarOpen
                ? "bg-[#1E1E1B] text-[#FF5722]"
                : "text-[#8E8D86] hover:text-[#F4F1EA] hover:bg-[#161614]"
            }`}
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            onClick={onToggleInfo}
            title="Toggle info panel"
            className="p-2 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] hover:bg-[#161614] transition cursor-pointer"
          >
            <PanelRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {searchBarOpen && (
        <div className="px-4 py-2 bg-[#161614] border-b border-[#282825] flex items-center gap-2.5 shrink-0">
          <Search className="w-3.5 h-3.5 text-[#8E8D86] shrink-0" />
          <input
            autoFocus
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`Search messages in ${conversation.name}...`}
            className="flex-1 bg-transparent text-xs text-[#F4F1EA] placeholder:text-[#8E8D86] focus:outline-none"
          />
          {searchResults !== null && (
            <span className="font-mono text-[10px] uppercase text-[#8E8D86] shrink-0">
              {searching ? "Searching..." : `${searchResults.length} found`}
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setSearchBarOpen(false);
              setSearchQuery("");
              setSearchResults(null);
            }}
            aria-label="Close conversation search"
            className="p-1 text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Spacious Message Timeline */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
        <div className="flex items-center justify-center my-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#8E8D86] px-3 py-1 rounded-full bg-[#161614] border border-[#282825]">
            {searchResults !== null ? `FILTERED • "${searchQuery.trim()}"` : dateBadge}
          </span>
        </div>

        {hasMore && !isLoadingMessages && searchResults === null && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onLoadOlder}
              className="px-3 py-1 rounded-lg bg-[#161614] border border-[#282825] hover:border-[#F4F1EA]/40 font-mono text-[10px] uppercase text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer transition"
            >
              Load Older Messages
            </button>
          </div>
        )}

        {isLoadingMessages || searching ? (
          <div className="py-12 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-[#8E8D86]">
              {searching ? "Searching messages..." : "Loading message history..."}
            </p>
          </div>
        ) : displayedMessages.length === 0 ? (
          <div className="py-12 text-center space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-widest text-[#8E8D86]">
              {searchResults !== null ? "No matching messages" : "No messages yet"}
            </p>
            {searchResults === null && (
              <p className="text-xs text-[#8E8D86]">
                Start the conversation with {conversation.name}.
              </p>
            )}
          </div>
        ) : (
          displayedMessages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isOwn={msg.senderId === currentUserId}
              isGroup={isGroup}
              onReply={onReply}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}

        {conversation.typing && searchResults === null && (
          <div className="flex items-center gap-2 pt-1 text-xs font-mono text-[#8E8D86]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF5722] animate-pulse" />
            <span>
              {conversation.typingText || `${conversation.name.split(" ")[0]} is typing...`}
            </span>
          </div>
        )}
      </div>

      <MessageComposer
        conversationId={conversation.id}
        recipientName={conversation.name}
        replyingTo={replyingTo}
        editingMessage={editingMessage}
        onCancelContext={onCancelContext}
        onSendMessage={onSendMessage}
        onTyping={onTyping}
        onStopTyping={onStopTyping}
      />
    </section>
  );
}
