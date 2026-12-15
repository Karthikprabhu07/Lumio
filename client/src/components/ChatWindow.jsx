import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Search,
  PanelRight,
  Plus,
  UserPlus,
  X,
  MessageSquare,
  ExternalLink,
  Lock,
} from "lucide-react";
import MessageBubble from "./MessageBubble";
import MessageComposer from "./MessageComposer";

function formatTimelineDatePill(messages) {
  const reference = messages?.[0]?.createdAt ? new Date(messages[0].createdAt) : new Date();
  if (Number.isNaN(reference.getTime())) return "TODAY";

  const now = new Date();
  const isToday =
    reference.getFullYear() === now.getFullYear() &&
    reference.getMonth() === now.getMonth() &&
    reference.getDate() === now.getDate();

  const day = String(reference.getDate()).padStart(2, "0");
  const month = reference.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  const year = reference.getFullYear();

  return isToday ? `TODAY • ${month} ${day}` : `${month} ${day}, ${year}`;
}

function MessageSkeletonStream() {
  return (
    <div className="max-w-4xl mx-auto w-full space-y-4 py-2">
      {[
        { align: "justify-start", w: "w-3/4 sm:w-1/2", h: "h-16" },
        { align: "justify-end", w: "w-2/3 sm:w-5/12", h: "h-20" },
        { align: "justify-start", w: "w-3/5 sm:w-1/2", h: "h-14" },
      ].map((item, idx) => (
        <div key={idx} className={`flex ${item.align}`}>
          <div
            className={`${item.w} rounded-xl border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] bg-[var(--elevated)]/65 p-3.5 space-y-2`}
          >
            <div className="h-3 w-24 rounded skeleton-shimmer" />
            <div className={`${item.h} w-full rounded-lg skeleton-shimmer`} />
          </div>
        </div>
      ))}
    </div>
  );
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
  onRetryMessage,
  onCancelContext,
  onSendMessage,
  onTyping,
  onStopTyping,
  onLoadOlder,
  onBackMobile,
  onToggleInfo,
  onInviteMember,
  onNewChat,
}) {
  const [searchBarOpen, setSearchBarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState(null);
  const [lightboxImage, setLightboxImage] = useState(null);

  const bottomAnchorRef = useRef(null);
  const prevLastMsgIdRef = useRef(null);

  useEffect(() => {
    setSearchBarOpen(false);
    setSearchQuery("");
    setSearchResults(null);
    setLightboxImage(null);
    prevLastMsgIdRef.current = null;
  }, [conversation?.id]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightboxImage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxImage]);

  useEffect(() => {
    if (!searchBarOpen || !conversation?.id) return;
    const trimmed = searchQuery.trim().toLowerCase();
    if (!trimmed) {
      setSearchResults(null);
      return;
    }

    const filtered = (messages || []).filter((m) => {
      const text = (m.content || "").toLowerCase();
      const fileName = (m.attachment?.name || "").toLowerCase();
      return text.includes(trimmed) || fileName.includes(trimmed);
    });
    setSearchResults(filtered);
  }, [searchBarOpen, searchQuery, conversation?.id, messages]);

  useEffect(() => {
    if (!messages?.length || searchResults !== null) return;
    const lastId = messages[messages.length - 1]?.id;
    if (lastId && lastId !== prevLastMsgIdRef.current) {
      const behavior = prevLastMsgIdRef.current ? "smooth" : "auto";
      prevLastMsgIdRef.current = lastId;
      bottomAnchorRef.current?.scrollIntoView({ behavior });
    }
  }, [messages, searchResults]);

  if (!conversation) {
    return (
      <section className="flex-1 quartz-panel md:rounded-xl md:quartz-chamfer border-0 md:border flex flex-col items-center justify-center p-8 text-center h-full">
        <div className="w-14 h-14 rounded-2xl bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] quartz-facet flex items-center justify-center mb-4">
          <MessageSquare className="w-6 h-6 text-[var(--text-primary)]" />
        </div>
        <h3 className="text-xl font-semibold text-[var(--text-primary)] tracking-tight">
          No chat selected
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-2 max-w-xs leading-relaxed">
          Select a conversation from the sidebar or start a new direct chat or group.
        </p>
        {onNewChat && (
          <button
            type="button"
            onClick={onNewChat}
            className="mt-5 px-4 py-2 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] text-[var(--action-ink)] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Chat</span>
          </button>
        )}
      </section>
    );
  }

  const isGroup = conversation.type === "group";
  const displayedMessages = searchResults !== null ? searchResults : messages;
  const datePill = formatTimelineDatePill(displayedMessages);
  const memberCount = conversation.members?.length || 0;

  return (
    <section className="relative flex-1 quartz-panel md:rounded-xl md:quartz-chamfer border-0 md:border flex flex-col h-full min-w-0 overflow-hidden transition-colors duration-200">
      {/* 56px Stage Header */}
      <header className="border-b border-[var(--bevel-bottom)] bg-[var(--panel)] quartz-facet pt-[env(safe-area-inset-top)] md:pt-0 px-3 sm:px-5 shrink-0 z-10">
        <div className="h-14 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to chats"
              className="md:hidden min-w-[44px] min-h-[44px] w-11 h-11 -ml-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="relative shrink-0">
              {conversation.avatarUrl ? (
                <img
                  src={conversation.avatarUrl}
                  alt={conversation.name}
                  className={`w-9 h-9 rounded-full object-cover border ${
                    !isGroup && conversation.online
                      ? "border-[var(--status-online)]"
                      : "border-[var(--bevel-top)]"
                  }`}
                />
              ) : (
                <div
                  className={`w-9 h-9 rounded-full bg-[var(--elevated)] border flex items-center justify-center font-mono text-xs font-medium text-[var(--text-primary)] ${
                    !isGroup && conversation.online
                      ? "border-[var(--status-online)]"
                      : "border-[var(--bevel-top)]"
                  }`}
                >
                  {conversation.initials}
                </div>
              )}
              {!isGroup && conversation.online && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] border-2 border-[var(--panel-solid)]" />
              )}
            </div>

            <div className="min-w-0">
              <h2
                title={conversation.name}
                className="text-sm sm:text-[15px] font-semibold tracking-tight text-[var(--text-primary)] truncate"
              >
                {conversation.name}
              </h2>
              <div className="flex items-center gap-1.5 flex-wrap font-mono text-[10px] tracking-wider text-[var(--text-secondary)] mt-0.5">
                {!isGroup && conversation.online && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)]" />
                )}
                <span className="uppercase">
                  {isGroup
                    ? `${memberCount} ${memberCount === 1 ? "member" : "members"}`
                    : conversation.online
                      ? "Online"
                      : "Offline"}
                </span>
                {!isGroup && conversation.otherUserPublicKey && (
                  <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                    <span aria-hidden="true">•</span>
                    <Lock className="w-2.5 h-2.5 text-[var(--status-online)] shrink-0" />
                    <span>End-to-end encrypted</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {isGroup && (
              <button
                type="button"
                onClick={onInviteMember || onToggleInfo}
                aria-label="Invite members"
                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-xs font-medium text-[var(--text-primary)] cursor-pointer transition"
              >
                <UserPlus className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[var(--text-secondary)]" />
                <span className="hidden sm:inline">Invite</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchBarOpen((prev) => {
                  if (prev) {
                    setSearchQuery("");
                    setSearchResults(null);
                  }
                  return !prev;
                });
              }}
              aria-label="Search in chat"
              className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border-t border-l border-r border-b text-xs font-medium cursor-pointer transition ${
                searchBarOpen
                  ? "bg-[var(--action-bg)] border-[var(--action-bg)] text-[var(--action-ink)]"
                  : "bg-[var(--elevated)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <button
              type="button"
              onClick={onToggleInfo}
              aria-label="Toggle info panel"
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
            >
              <PanelRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Info</span>
            </button>
          </div>
        </div>

        {searchBarOpen && (
          <div className="py-2 border-t border-[var(--bevel-bottom)] flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search messages in ${conversation.name}...`}
              className="flex-1 bg-transparent text-base sm:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {searchResults !== null && (
              <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] shrink-0">
                {searchResults.length} found
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchBarOpen(false);
                setSearchQuery("");
                setSearchResults(null);
              }}
              aria-label="Close message search"
              className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 p-1.5 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-5 pb-3 pt-4">
        <div className="max-w-4xl mx-auto w-full">
          <div className="flex items-center justify-center mb-4">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)] px-3.5 py-1 rounded-full bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)]">
              {searchResults !== null
                ? `FILTERED • "${searchQuery.trim()}"`
                : datePill}
            </span>
          </div>

          {hasMore && !isLoadingMessages && searchResults === null && (
            <div className="flex justify-center mb-4">
              <button
                type="button"
                onClick={onLoadOlder}
                className="px-3.5 py-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] font-mono text-[10px] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
              >
                Load Older Messages
              </button>
            </div>
          )}

          {isLoadingMessages ? (
            <MessageSkeletonStream />
          ) : displayedMessages.length === 0 ? (
            <div className="min-h-[240px] flex flex-col items-center justify-center text-center py-10">
              <div className="w-11 h-11 rounded-xl bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-center mb-3">
                <MessageSquare className="w-5 h-5 text-[var(--text-secondary)]" />
              </div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                {searchResults !== null ? "No matching messages" : "No messages yet"}
              </p>
              {searchResults === null && (
                <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                  Send a message to {conversation.name} or share a file below.
                </p>
              )}
            </div>
          ) : (
            <div className="pb-2">
              {displayedMessages.map((msg, idx) => {
                const prevMsg = displayedMessages[idx - 1];
                const isFirstInCluster = !prevMsg || prevMsg.senderId !== msg.senderId;

                return (
                  <MessageBubble
                    key={msg.id}
                    message={msg}
                    isOwn={msg.senderId === currentUserId}
                    isGroup={isGroup}
                    isFirstInCluster={isFirstInCluster}
                    onReply={onReply}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onRetry={onRetryMessage}
                    onPreviewImage={setLightboxImage}
                  />
                );
              })}
            </div>
          )}

          {/* Typing Indicator */}
          {conversation.typing && searchResults === null && (
            <div className="mt-3 flex items-center animate-msg-in">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[var(--msg-in-bg)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)]">
                <span className="flex items-center gap-1">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--text-secondary)] animate-typing-dot"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--text-secondary)] animate-typing-dot"
                    style={{ animationDelay: "160ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--text-secondary)] animate-typing-dot"
                    style={{ animationDelay: "320ms" }}
                  />
                </span>
                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                  {conversation.typingText || `${conversation.name.split(" ")[0]} is typing...`}
                </span>
              </div>
            </div>
          )}

          <div ref={bottomAnchorRef} />
        </div>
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

      {/* Image Lightbox Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-[var(--overlay)] backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full quartz-panel rounded-xl quartz-chamfer overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 h-12 border-b border-[var(--bevel-bottom)] flex items-center justify-between gap-3">
              <span title={lightboxImage.name} className="font-mono text-xs text-[var(--text-primary)] truncate">
                {lightboxImage.name}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-[var(--action-bg)] hover:bg-[var(--action-hover)] text-[11px] font-mono font-medium text-[var(--action-ink)] inline-flex items-center gap-1.5"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Close image preview"
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-[var(--canvas)]/70 flex items-center justify-center p-3">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="max-h-[75dvh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
