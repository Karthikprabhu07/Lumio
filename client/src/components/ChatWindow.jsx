import { useEffect, useRef, useState } from "react";
import MessageBubble from "./MessageBubble";
import MessageComposer from "./MessageComposer";
import { getMessagesRequest } from "../services/chatService";

function getDateStamp(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) {
    const fallback = new Date();
    const d = String(fallback.getDate()).padStart(2, "0");
    const m = fallback.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
    return `${d} ${m} ${fallback.getFullYear()}`;
  }
  const day = String(date.getDate()).padStart(2, "0");
  const month = date.toLocaleDateString("en-US", { month: "short" }).toUpperCase();
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

function getDateKey(value) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return "TODAY";
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function formatWritingLine(conversation) {
  const raw = conversation?.typingText;
  if (!raw) {
    const first = (conversation?.name || "Someone").split(" ")[0];
    return `${first.toUpperCase()} IS WRITING`;
  }
  return raw
    .replace(/is typing\.{0,3}/i, "IS WRITING")
    .replace(/are typing\.{0,3}/i, "ARE WRITING")
    .trim()
    .toUpperCase();
}

function MessageSkeletonStream() {
  return (
    <div className="px-3 sm:px-6 space-y-5 py-2">
      {[
        { w1: "w-24", w2: "w-64" },
        { w1: "w-16", w2: "w-72" },
        { w1: "w-28", w2: "w-52" },
        { w1: "w-20", w2: "w-60" },
      ].map((row, idx) => (
        <div
          key={idx}
          className="grid grid-cols-[72px_1fr] sm:grid-cols-[88px_1fr] gap-3 sm:gap-4"
        >
          <div className="h-3 w-12 skeleton-rule mt-1" />
          <div className="space-y-2">
            <div className={`h-2.5 ${row.w1} skeleton-rule`} />
            <div className={`h-4 ${row.w2} max-w-full skeleton-rule`} />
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
      <section className="flex-1 bg-[var(--sheet)] flex flex-col justify-start p-6 sm:p-10 md:p-12 text-left">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
          MANUSCRIPT STAGE
        </p>
        <p className="font-serif-ledger italic text-2xl sm:text-[28px] leading-snug text-[var(--ink)] mt-2 max-w-xl">
          Select a thread from the index to read or enter correspondence.
        </p>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] mt-3">
          USE INDEX ON THE LEFT OR PRESS ⌘K TO JUMP DIRECTLY.
        </p>
        {onNewChat && (
          <div className="mt-6">
            <button
              type="button"
              onClick={onNewChat}
              className="px-4 py-2 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] font-mono text-[11px] uppercase tracking-[0.08em] transition-colors cursor-pointer"
            >
              NEW THREAD +
            </button>
          </div>
        )}
      </section>
    );
  }

  const isGroup = conversation.type === "group";
  const displayedMessages = searchResults !== null ? searchResults : messages;
  const memberCount = conversation.members?.length || 0;
  const statusSummary = isGroup
    ? `GROUP · ${memberCount} ${memberCount === 1 ? "MEMBER" : "MEMBERS"}`
    : `${conversation.online ? "LIT" : "DIM"} · DIRECT`;

  return (
    <section className="relative flex-1 bg-[var(--sheet)] flex flex-col h-full min-w-0 overflow-hidden">
      {/* Ruled Stage Header Row */}
      <header className="border-b border-[var(--rule)] bg-[var(--sheet)] px-4 sm:px-6 py-3 shrink-0 z-10">
        <div className="flex items-start sm:items-end justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={onBackMobile}
                aria-label="Back to index"
                className="md:hidden font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] border-b border-[var(--rule)] pb-0.5 shrink-0 cursor-pointer"
              >
                ← INDEX
              </button>
              <h2
                title={conversation.name}
                className="font-serif-ledger text-2xl sm:text-[32px] leading-[1.12] font-normal tracking-[-0.02em] text-[var(--ink)] truncate"
              >
                {conversation.name}
              </h2>
            </div>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] mt-1 truncate">
              {!isGroup && conversation.online ? (
                <>
                  <span className="text-[var(--signal)] font-semibold">LIT</span>
                  <span> · DIRECT</span>
                </>
              ) : (
                statusSummary
              )}
              {!isGroup && conversation.handle ? ` · ${conversation.handle}` : ""}
            </p>
          </div>

          <div className="flex items-center gap-4 shrink-0 pt-1">
            {isGroup && (
              <button
                type="button"
                onClick={onInviteMember || onToggleInfo}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer transition-colors"
              >
                INVITE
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
              className={`font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors cursor-pointer ${
                searchBarOpen
                  ? "border-[var(--signal)] text-[var(--ink)] font-medium"
                  : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
              }`}
            >
              SEARCH
            </button>
            <button
              type="button"
              onClick={onToggleInfo}
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer transition-colors"
            >
              NOTES
            </button>
          </div>
        </div>

        {searchBarOpen && (
          <div className="mt-3 pt-2.5 border-t border-[var(--rule)] flex items-center gap-3">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] shrink-0">
              FIND:
            </span>
            <input
              autoFocus
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search in ${conversation.name}…`}
              className="flex-1 min-w-0 bg-transparent font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
            />
            {searchResults !== null && (
              <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] shrink-0">
                {searching ? "SEARCHING…" : `${searchResults.length} FOUND`}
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
              className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer shrink-0"
            >
              [CLOSE]
            </button>
          </div>
        )}
      </header>

      {/* Manuscript Stream */}
      <div className="flex-1 overflow-y-auto py-4">
        {hasMore && !isLoadingMessages && searchResults === null && (
          <div className="px-3 sm:px-6 mb-4">
            <button
              type="button"
              onClick={onLoadOlder}
              className="w-full py-2 border-y border-[var(--rule)] font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] hover:bg-[var(--paper)] transition-colors cursor-pointer"
            >
              LOAD EARLIER ENTRIES
            </button>
          </div>
        )}

        {isLoadingMessages || searching ? (
          <MessageSkeletonStream />
        ) : displayedMessages.length === 0 ? (
          <div className="px-3 sm:px-6 py-8 grid grid-cols-[72px_1fr] sm:grid-cols-[88px_1fr] gap-3 sm:gap-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] pt-1">
              {getDateStamp()}
            </span>
            <div className="space-y-1.5 text-left">
              <p className="font-serif-ledger italic text-[20px] leading-snug text-[var(--ink)]">
                {searchResults !== null
                  ? "No matching entries in this ledger."
                  : `Nothing entered yet with ${conversation.name}.`}
              </p>
              {searchResults === null && (
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                  WRITE A LINE BELOW OR ATTACH A FILE.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="pb-2">
            {displayedMessages.map((msg, idx) => {
              const prevMsg = displayedMessages[idx - 1];
              const currentDayKey = getDateKey(msg.createdAt);
              const prevDayKey = prevMsg ? getDateKey(prevMsg.createdAt) : null;
              const isNewDay = idx === 0 || currentDayKey !== prevDayKey;
              const isFirstInCluster =
                isNewDay || !prevMsg || prevMsg.senderId !== msg.senderId;

              return (
                <div key={msg.id}>
                  {isNewDay && (
                    <div
                      className={`flex items-center gap-3 px-3 sm:px-6 ${
                        idx === 0 ? "mt-1 mb-4" : "my-6"
                      }`}
                    >
                      <span className="flex-1 h-[3px] border-t border-b border-[var(--rule)]" />
                      <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] shrink-0">
                        {searchResults !== null
                          ? `FILTER · "${searchQuery.trim().toUpperCase()}"`
                          : getDateStamp(msg.createdAt)}
                      </span>
                      <span className="flex-1 h-[3px] border-t border-b border-[var(--rule)]" />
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

        {/* Inline Monospace Writing Caret */}
        {conversation.typing && searchResults === null && (
          <div className="mt-4 px-3 sm:px-6 grid grid-cols-[72px_1fr] sm:grid-cols-[88px_1fr] gap-3 sm:gap-4 items-center">
            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              LIVE
            </span>
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              {formatWritingLine(conversation)}
              <span className="text-[var(--signal)] animate-caret-blink">▌</span>
            </p>
          </div>
        )}

        <div ref={bottomAnchorRef} />
      </div>

      {/* Docked Ledger Composer */}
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

      {/* Ruled Lightbox Plate */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 bg-[var(--overlay)] flex items-center justify-center p-4"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="max-w-3xl w-full bg-[var(--sheet)] border border-[var(--rule-strong)] rounded-[2px] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 h-11 border-b border-[var(--rule)] flex items-center justify-between gap-3">
              <span
                title={lightboxImage.name}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] truncate"
              >
                {lightboxImage.name}
              </span>
              <div className="flex items-center gap-4 shrink-0">
                <a
                  href={lightboxImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] hover:underline underline-offset-4"
                >
                  OPEN ↗
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxImage(null)}
                  aria-label="Close image preview"
                  className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
                >
                  [ESC]
                </button>
              </div>
            </div>
            <div className="bg-[var(--paper)] flex items-center justify-center p-4">
              <img
                src={lightboxImage.url}
                alt={lightboxImage.name}
                className="max-h-[75dvh] w-auto object-contain border border-[var(--rule)]"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
