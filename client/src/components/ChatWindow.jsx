import { useEffect, useMemo, useRef, useState } from "react";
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

function getDayKey(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "TODAY";
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatDayStampLabel(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    return now
      .toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
      .toUpperCase();
  }
  return date
    .toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
    .toUpperCase();
}

function formatWritingIndicator(typingText, fallbackName = "Someone") {
  if (!typingText) {
    return `${fallbackName.split(" ")[0]} is writing...`;
  }
  return typingText
    .replace(/is typing/i, "is writing")
    .replace(/are typing/i, "are writing");
}

function MessageSkeletonStream() {
  return (
    <div className="max-w-[740px] mx-auto w-full space-y-3 py-2">
      {["h-16", "h-20", "h-14"].map((heightClass, idx) => (
        <div
          key={idx}
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5"
        >
          <div className="h-3 w-32 rounded-sm skeleton-shimmer" />
          <div className={`${heightClass} w-full rounded-sm skeleton-shimmer`} />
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

  const displayedMessages = searchResults !== null ? searchResults : messages;

  const dayCounts = useMemo(() => {
    const map = new Map();
    for (const msg of displayedMessages || []) {
      const key = getDayKey(msg.createdAt);
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [displayedMessages]);

  if (!conversation) {
    return (
      <section className="flex-1 washi-grid flex flex-col justify-start p-8 sm:p-12 text-left h-full">
        <div className="max-w-md border border-[var(--border)] bg-[var(--surface)] rounded-lg p-6 space-y-3">
          <div className="w-10 h-10 rounded-md border border-[var(--border)] bg-[var(--elevated)] flex items-center justify-center">
            <MessageSquarePlus className="w-5 h-5 text-[var(--seal)]" />
          </div>
          <h3 className="font-display text-2xl text-[var(--ink)]">
            No Thread Open
          </h3>
          <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
            Select an entry from the notebook index on the left or open a new correspondence thread.
          </p>
          {onNewChat && (
            <button
              type="button"
              onClick={onNewChat}
              className="mt-2 px-4 py-2 rounded-md bg-[var(--seal)] hover:opacity-90 text-[var(--seal-ink)] font-mono text-[11px] uppercase tracking-wider font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> New Entry
            </button>
          )}
        </div>
      </section>
    );
  }

  const isGroup = conversation.type === "group";
  const memberCount = conversation.members?.length || 0;

  return (
    <section className="relative flex-1 washi-grid flex flex-col h-full min-w-0 overflow-hidden transition-colors duration-200">
      {/* Ruled Notebook Header */}
      <header className="border-b border-[var(--border)] bg-[var(--surface)] px-4 sm:px-6 shrink-0 z-10">
        <div className="h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackMobile}
              aria-label="Back to thread index"
              className="md:hidden p-1.5 -ml-1 rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <h2
                title={conversation.name}
                className="font-display text-2xl leading-none font-medium text-[var(--ink)] truncate"
              >
                {conversation.name}
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-wider mt-1 truncate">
                {isGroup ? (
                  <span className="text-[var(--ink-muted)]">
                    GROUP • {memberCount} {memberCount === 1 ? "MEMBER" : "MEMBERS"}
                  </span>
                ) : conversation.online ? (
                  <span className="text-[var(--matcha)] font-medium">
                    DIRECT • ONLINE
                  </span>
                ) : (
                  <span className="text-[var(--ink-muted)]">DIRECT • OFFLINE</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {isGroup && (
              <button
                type="button"
                onClick={onInviteMember || onToggleInfo}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--seal)] text-xs font-medium text-[var(--ink)] cursor-pointer transition-colors"
              >
                <UserPlus className="w-3.5 h-3.5 text-[var(--seal)]" />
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
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium cursor-pointer transition-colors ${
                searchBarOpen
                  ? "border-[var(--seal)] bg-[var(--seal-tint)] text-[var(--seal)]"
                  : "border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Search</span>
            </button>
            <button
              type="button"
              onClick={onToggleInfo}
              aria-label="Toggle dossier"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              <PanelRight className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dossier</span>
            </button>
          </div>
        </div>

        {searchBarOpen && (
          <div className="py-2 border-t border-[var(--divider)] flex items-center gap-2.5">
            <Search className="w-3.5 h-3.5 text-[var(--slate-accent)] shrink-0" />
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search notes in ${conversation.name}…`}
              className="flex-1 bg-transparent text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
            {searchResults !== null && (
              <span className="font-mono text-[10px] uppercase text-[var(--ink-muted)] shrink-0 tabular-nums">
                {searching ? "Searching…" : `${searchResults.length} found`}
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
              className="p-1 rounded-sm text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </header>

      {/* Graph-Paper Transcript Stream */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 pb-3 pt-4">
        <div className="max-w-[740px] mx-auto w-full">
          {hasMore && !isLoadingMessages && searchResults === null && (
            <div className="flex justify-center mb-4">
              <button
                type="button"
                onClick={onLoadOlder}
                className="px-3.5 py-1.5 rounded-md bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--seal)] font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
              >
                Load Earlier Notes
              </button>
            </div>
          )}

          {isLoadingMessages || searching ? (
            <MessageSkeletonStream />
          ) : displayedMessages.length === 0 ? (
            <div className="my-6 p-6 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-left space-y-2">
              <p className="font-display text-xl text-[var(--ink)]">
                {searchResults !== null ? "No matching entries found" : "Blank notebook page"}
              </p>
              {searchResults === null && (
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  Write a note to {conversation.name} or attach a document below to begin this thread.
                </p>
              )}
            </div>
          ) : (
            <div className="pb-2">
              {displayedMessages.map((msg, idx) => {
                const prevMsg = displayedMessages[idx - 1];
                const dayKey = getDayKey(msg.createdAt);
                const prevDayKey = prevMsg ? getDayKey(prevMsg.createdAt) : null;
                const isNewDay = idx === 0 || dayKey !== prevDayKey;
                const countForDay = dayCounts.get(dayKey) || 0;
                const isFirstInCluster =
                  isNewDay || !prevMsg || prevMsg.senderId !== msg.senderId;

                return (
                  <div key={msg.id}>
                    {isNewDay && (
                      <div
                        className={`flex items-center gap-3 ${
                          idx === 0 ? "mb-4" : "my-5"
                        }`}
                      >
                        <span className="flex-1 border-t border-[var(--border)]" />
                        <span className="px-3 py-1 rounded-sm border border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] uppercase tracking-widest text-[var(--ink-muted)] shrink-0">
                          {searchResults !== null
                            ? `FILTERED • ${displayedMessages.length} ${
                                displayedMessages.length === 1 ? "MATCH" : "MATCHES"
                              }`
                            : `${formatDayStampLabel(msg.createdAt)} • ${countForDay} ${
                                countForDay === 1 ? "MESSAGE" : "MESSAGES"
                              }`}
                        </span>
                        <span className="flex-1 border-t border-[var(--border)]" />
                      </div>
                    )}

                    <MessageBubble
                      message={msg}
                      isOwn={msg.senderId === currentUserId}
                      isFirstInCluster={isFirstInCluster}
                      onReply={onReply}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      onRetry={onRetryMessage}
                      onPreviewImage={setLightboxImage}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Notebook Writing Typing Note */}
          {conversation.typing && searchResults === null && (
            <div className="mt-3 flex items-center animate-msg-in">
              <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)]">
                <span className="flex items-center gap-1">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--ink-muted)] animate-typing-dot"
                    style={{ animationDelay: "0ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--ink-muted)] animate-typing-dot"
                    style={{ animationDelay: "160ms" }}
                  />
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--ink-muted)] animate-typing-dot"
                    style={{ animationDelay: "320ms" }}
                  />
                </span>
                <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                  {formatWritingIndicator(conversation.typingText, conversation.name)}
                </span>
              </div>
            </div>
          )}

          <div ref={bottomAnchorRef} />
        </div>
      </div>

      {/* Ruled Stationery Writing Pad */}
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

      {/* Image Plate Preview Modal */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-[var(--overlay)] flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 h-12 border-b border-[var(--border)] flex items-center justify-between gap-3">
              <span
                title={lightboxImage.name}
                className="font-mono text-xs text-[var(--ink)] truncate"
              >
                {lightboxImage.name}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={lightboxImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--seal)] text-[11px] font-mono text-[var(--seal)] inline-flex items-center gap-1.5"
                >
                  Open <ExternalLink className="w-3 h-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Close image preview"
                  className="p-1.5 rounded-md text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="bg-[var(--canvas)] flex items-center justify-center p-3">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="max-h-[75dvh] w-auto object-contain rounded-sm border border-[var(--border)]"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
