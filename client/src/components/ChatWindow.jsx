import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Search,
  PanelRight,
  Plus,
  UserPlus,
  X,
  MessageSquarePlus,
  ExternalLink,
} from "lucide-react";
import MessageBubble from "./MessageBubble";
import MessageComposer from "./MessageComposer";
import { getMessagesRequest } from "../services/chatService";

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

  return isToday ? `TODAY • ${day} ${month} ${year}` : `${day} ${month} ${year}`;
}

function MessageSkeletonStream() {
  return (
    <div className="max-w-[700px] mx-auto w-full space-y-4 py-2">
      {[
        { w1: "w-32", h: "h-16" },
        { w1: "w-28", h: "h-20" },
        { w1: "w-36", h: "h-14" },
      ].map((item, idx) => (
        <div
          key={idx}
          className="rounded-xl border border-[var(--border-specular)] bg-[var(--bg-elevated)]/45 p-4 space-y-2.5"
        >
          <div className={`h-3 ${item.w1} rounded skeleton-shimmer`} />
          <div className={`${item.h} w-full rounded-lg skeleton-shimmer`} />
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
      <section className="flex-1 glass-panel glass-border-top rounded-none md:rounded-2xl border-0 md:border flex flex-col items-center justify-center p-8 text-center h-full">
        <div className="w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-gold-soft)] flex items-center justify-center mb-4 shadow-[0_0_20px_var(--accent-gold-glow)]">
          <MessageSquarePlus className="w-6 h-6 text-[var(--accent-gold)]" />
        </div>
        <h3 className="font-display text-3xl text-[var(--text-primary)] tracking-tight">
          No Flow Selected
        </h3>
        <p className="text-xs text-[var(--text-secondary)] mt-2 max-w-xs leading-relaxed">
          Choose a flow from the left index or start a new private thread or workspace group.
        </p>
        {onNewChat && (
          <button
            type="button"
            onClick={onNewChat}
            className="mt-5 px-4 py-2 rounded-xl bg-[var(--accent-gold)] hover:bg-[var(--accent-gold-hover)] text-[var(--accent-on-gold)] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Start New Thread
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
    <section className="relative flex-1 glass-panel glass-border-top rounded-none md:rounded-2xl border-0 md:border flex flex-col h-full min-w-0 overflow-hidden transition-colors duration-200">
      {/* Frosted Header Row */}
      <header className="border-b border-[var(--border-specular)] bg-[var(--bg-glass)] backdrop-blur-xl px-4 sm:px-6 shrink-0 z-10">
        <div className="h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to active flows"
              className="md:hidden p-1.5 -ml-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2
                  title={conversation.name}
                  className="font-display text-2xl sm:text-[28px] leading-none font-normal tracking-tight text-[var(--text-primary)] truncate"
                >
                  {conversation.name}
                </h2>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono text-[9px] uppercase tracking-wider shrink-0 ${
                    !isGroup && conversation.online
                      ? "border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] text-[var(--accent-gold)]"
                      : "border-[var(--border-specular)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
                  }`}
                >
                  {!isGroup && conversation.online && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)] animate-pulse" />
                  )}
                  {isGroup
                    ? `GROUP • ${memberCount} MEMBERS`
                    : conversation.online
                      ? "ONLINE • DIRECT"
                      : "OFFLINE • DIRECT"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isGroup && (
              <button
                type="button"
                onClick={onInviteMember || onToggleInfo}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-xs font-medium text-[var(--text-primary)] cursor-pointer transition"
              >
                <UserPlus className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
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
              aria-label="Search in thread"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium cursor-pointer transition ${
                searchBarOpen
                  ? "border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] text-[var(--accent-gold)]"
                  : "bg-[var(--bg-elevated)] border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <button
              type="button"
              onClick={onToggleInfo}
              aria-label="Toggle dossier"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
            >
              <PanelRight className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dossier</span>
            </button>
          </div>
        </div>

        {searchBarOpen && (
          <div className="py-2.5 border-t border-[var(--border-specular)] flex items-center gap-2.5">
            <Search className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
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
      </header>

      {/* Chronological Flow Timeline */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 pb-3 pt-4">
        <div className="max-w-[700px] mx-auto w-full">
          <div className="flex items-center justify-center mb-4">
            <span className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)] px-3.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-specular)]">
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
                className="px-3.5 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] font-mono text-[10px] uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
              >
                Load Older Messages
              </button>
            </div>
          )}

          {isLoadingMessages || searching ? (
            <MessageSkeletonStream />
          ) : displayedMessages.length === 0 ? (
            <div className="min-h-[260px] flex flex-col items-center justify-center text-center py-10">
              <div className="w-12 h-12 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-gold-soft)] flex items-center justify-center mb-3">
                <MessageSquarePlus className="w-5 h-5 text-[var(--accent-gold)]" />
              </div>
              <p className="font-display text-2xl text-[var(--text-primary)]">
                {searchResults !== null ? "No matching entries" : "Start the flow"}
              </p>
              {searchResults === null && (
                <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs">
                  Send a message to {conversation.name} or attach an image or document below.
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

          {/* Animated Typing Indicator Glass Pill */}
          {conversation.typing && searchResults === null && (
            <div className="mt-3 flex items-center animate-msg-in">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-specular)]">
                <span className="flex items-center gap-1">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] animate-typing-dot"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] animate-typing-dot"
                    style={{ animationDelay: "160ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--accent-gold)] animate-typing-dot"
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

      {/* Floating Glass Composer */}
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
          className="fixed inset-0 z-50 bg-[var(--backdrop-overlay)] backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full glass-panel glass-border-top overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 h-12 border-b border-[var(--border-specular)] flex items-center justify-between gap-3">
              <span title={lightboxImage.name} className="font-mono text-xs text-[var(--text-primary)] truncate">
                {lightboxImage.name}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[11px] font-mono text-[var(--accent-gold)] inline-flex items-center gap-1.5"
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
