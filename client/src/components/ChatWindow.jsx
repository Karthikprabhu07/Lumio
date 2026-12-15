import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Search,
  PanelRight,
  Plus,
  X,
  MessageSquarePlus,
  ExternalLink,
} from "lucide-react";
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

function MessageSkeletonStream() {
  return (
    <div className="space-y-4 py-2">
      <div className="flex items-end gap-2.5">
        <div className="w-7 h-7 rounded-xl skeleton-shimmer shrink-0" />
        <div className="h-12 w-56 rounded-2xl skeleton-shimmer" />
      </div>
      <div className="flex justify-end">
        <div className="h-10 w-64 rounded-2xl skeleton-shimmer" />
      </div>
      <div className="flex items-end gap-2.5">
        <div className="w-7 h-7 rounded-xl skeleton-shimmer shrink-0" />
        <div className="space-y-1.5">
          <div className="h-10 w-48 rounded-2xl skeleton-shimmer" />
          <div className="h-14 w-72 rounded-2xl skeleton-shimmer" />
        </div>
      </div>
      <div className="flex justify-end">
        <div className="h-12 w-52 rounded-2xl skeleton-shimmer" />
      </div>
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
  const [searching, setSearching] = useState(false);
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
      <section className="flex-1 spatial-panel border-0 md:border md:rounded-2xl flex flex-col items-center justify-center p-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mb-4">
          <MessageSquarePlus className="w-6 h-6 text-[var(--accent-teal)]" />
        </div>
        <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
          No Conversation Selected
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-1.5 max-w-xs leading-relaxed">
          Choose a thread from the sidebar or start a new private or group conversation.
        </p>
        {onNewChat && (
          <button
            type="button"
            onClick={onNewChat}
            className="mt-5 px-4 py-2.5 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] text-[var(--accent-on-teal)] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" /> Start New Conversation
          </button>
        )}
      </section>
    );
  }

  const isGroup = conversation.type === "group";
  const displayedMessages = searchResults !== null ? searchResults : messages;
  const dateBadge = formatTimelineDateBadge(displayedMessages);

  return (
    <section className="relative flex-1 spatial-panel border-0 md:border md:rounded-2xl flex flex-col h-full min-w-0 overflow-hidden transition-colors duration-200">
      {/* Translucent Floating Sticky Header */}
      <div className="absolute top-0 inset-x-0 z-10 backdrop-blur-xl bg-[var(--bg-panel-translucent)] border-b border-[var(--border-subtle)]">
        <div className="h-14 px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to inbox"
              className="md:hidden p-1.5 -ml-1 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="relative w-9 h-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-strong)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0">
              {conversation.initials}
              {!isGroup && conversation.online && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-panel)]" />
              )}
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                {conversation.name}
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                {!isGroup && conversation.online ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#22C55E]/12 text-[var(--status-online)] font-mono text-[9px] uppercase tracking-wider font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)] animate-pulse" />
                    Online • Active Now
                  </span>
                ) : (
                  <p className="font-mono text-[10px] uppercase tracking-wide text-[var(--text-secondary)] truncate">
                    {conversation.handle}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isGroup && (
              <button
                type="button"
                onClick={onInviteMember || onToggleInfo}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--accent-teal)]" /> Invite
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
              title="Search in conversation"
              className={`p-2 rounded-xl transition cursor-pointer ${
                searchBarOpen
                  ? "bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
              }`}
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleInfo}
              title="Toggle info panel"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              <PanelRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {searchBarOpen && (
          <div className="px-4 py-2 border-t border-[var(--border-subtle)] flex items-center gap-2.5">
            <Search className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search messages in ${conversation.name}...`}
              className="flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
            />
            {searchResults !== null && (
              <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] shrink-0">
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
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Message Timeline (scrolls smoothly beneath translucent header) */}
      <div
        className={`flex-1 overflow-y-auto px-4 sm:px-6 pb-3 ${
          searchBarOpen ? "pt-28" : "pt-18"
        }`}
      >
        <div className="flex items-center justify-center my-2">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)] px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            {searchResults !== null ? `FILTERED • "${searchQuery.trim()}"` : dateBadge}
          </span>
        </div>

        {hasMore && !isLoadingMessages && searchResults === null && (
          <div className="flex justify-center my-3">
            <button
              type="button"
              onClick={onLoadOlder}
              className="px-3.5 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-teal)] font-mono text-[10px] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
            >
              Load Older Messages
            </button>
          </div>
        )}

        {isLoadingMessages || searching ? (
          <MessageSkeletonStream />
        ) : displayedMessages.length === 0 ? (
          <div className="min-h-[260px] flex flex-col items-center justify-center text-center py-10">
            <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center mb-3">
              <MessageSquarePlus className="w-5 h-5 text-[var(--accent-teal)]" />
            </div>
            <p className="font-display text-sm font-semibold text-[var(--text-primary)]">
              {searchResults !== null ? "No matching messages" : "Start the conversation"}
            </p>
            {searchResults === null && (
              <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                Say hello to {conversation.name} or share an image or document below.
              </p>
            )}
          </div>
        ) : (
          <div className="pb-2">
            {displayedMessages.map((msg, idx) => {
              const prevMsg = displayedMessages[idx - 1];
              const nextMsg = displayedMessages[idx + 1];
              const isFirstInCluster = !prevMsg || prevMsg.senderId !== msg.senderId;
              const isLastInCluster = !nextMsg || nextMsg.senderId !== msg.senderId;

              return (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  isOwn={msg.senderId === currentUserId}
                  isGroup={isGroup}
                  isFirstInCluster={isFirstInCluster}
                  isLastInCluster={isLastInCluster}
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

        {/* Animated Typing Indicator Pill */}
        {conversation.typing && searchResults === null && (
          <div className="mt-3 flex items-center gap-2 animate-msg-in">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-[var(--bubble-in-bg)] border border-[var(--border-subtle)]">
              <span className="flex items-center gap-1">
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-teal)] animate-typing-dot"
                  style={{ animationDelay: "0ms" }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-teal)] animate-typing-dot"
                  style={{ animationDelay: "160ms" }}
                />
                <span
                  className="w-1.5 h-1.5 rounded-full bg-[var(--accent-teal)] animate-typing-dot"
                  style={{ animationDelay: "320ms" }}
                />
              </span>
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                {conversation.typingText || `${conversation.name.split(" ")[0]} is typing`}
              </span>
            </div>
          </div>
        )}

        <div ref={bottomAnchorRef} />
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

      {/* Image Lightbox Preview */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-[var(--backdrop-overlay)] backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full spatial-panel rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 h-12 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <span className="font-mono text-xs text-[var(--text-primary)] truncate">
                {lightboxImage.name}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-teal)] text-[11px] font-mono text-[var(--text-primary)] inline-flex items-center gap-1.5"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-black/40 flex items-center justify-center p-3">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="max-h-[75dvh] w-auto object-contain rounded-xl"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
