import { useState } from "react";
import {
  Check,
  CheckCheck,
  Clock,
  RotateCcw,
  FileText,
  Download,
  Image,
  Reply,
  Pencil,
  Trash2,
  Maximize2,
  Lock,
} from "lucide-react";
import { UNDECRYPTABLE_FALLBACK } from "../utils/cryptoEngine";
import { formatMessageTime } from "../utils/formatTime";

function getFileExtension(filename = "") {
  const parts = String(filename).split(".");
  if (parts.length < 2) return "FILE";
  return parts.pop().slice(0, 4).toUpperCase();
}

function normalizeReactions(reactions) {
  if (!reactions) return [];
  if (Array.isArray(reactions)) {
    return reactions
      .filter(Boolean)
      .map((item, idx) => {
        if (typeof item === "string") return { key: `${item}-${idx}`, label: item };
        const symbol = item.emoji || item.symbol || item.label || "";
        const count = item.count ?? item.total ?? 1;
        return {
          key: item.id || symbol || idx,
          label: `${symbol} ${count}`.trim(),
        };
      })
      .filter((r) => r.label);
  }
  if (typeof reactions === "object") {
    return Object.entries(reactions)
      .filter(([, count]) => Number(count) > 0)
      .map(([emoji, count]) => ({
        key: emoji,
        label: `${emoji} ${count}`,
      }));
  }
  return [];
}

export default function MessageBubble({
  message,
  isOwn,
  isGroup = false,
  isFirstInCluster = true,
  onReply,
  onEdit,
  onDelete,
  onRetry,
  onPreviewImage,
}) {
  const [touchMenuOpen, setTouchMenuOpen] = useState(false);

  const isSending = message.status === "sending";
  const isFailed = message.status === "failed";
  const reactionPills = normalizeReactions(message.reactions);

  const renderTicks = () => {
    if (!isOwn) return null;

    if (isSending) {
      return (
        <span title="Sending" aria-label="Sending" className="inline-flex text-[var(--text-muted)]">
          <Clock className="w-3 h-3" />
        </span>
      );
    }

    if (isFailed) {
      return (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRetry?.(message);
          }}
          title="Failed to send. Click to retry."
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--status-danger-soft)] text-[var(--status-danger)] hover:opacity-90 font-mono text-[10px] font-semibold cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          Retry
        </button>
      );
    }

    if (message.status === "read") {
      return (
        <span title="Read" aria-label="Read" className="inline-flex text-[var(--status-online)]">
          <CheckCheck className="w-3.5 h-3.5" />
        </span>
      );
    }

    if (message.status === "delivered") {
      return (
        <span title="Delivered" aria-label="Delivered" className="inline-flex text-[var(--text-secondary)]">
          <CheckCheck className="w-3.5 h-3.5" />
        </span>
      );
    }

    return (
      <span title="Sent" aria-label="Sent" className="inline-flex text-[var(--text-muted)]">
        <Check className="w-3.5 h-3.5" />
      </span>
    );
  };

  return (
    <article
      onClick={() => setTouchMenuOpen((prev) => !prev)}
      className={`animate-msg-in group flex w-full ${
        isOwn ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`flex items-end gap-2 max-w-[82%] sm:max-w-[68%] min-w-0 ${
          isOwn ? "flex-row-reverse" : "flex-row"
        }`}
      >
        {!isOwn && (
          <div className="w-7 shrink-0 flex justify-center">
            {isFirstInCluster ? (
              message.senderAvatar ? (
                <img
                  src={message.senderAvatar}
                  alt={message.senderName || "User"}
                  className="w-7 h-7 rounded-full object-cover border border-[var(--bevel-top)]"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex items-center justify-center font-mono text-[10px] font-medium text-[var(--text-primary)]">
                  {message.senderInitials || (message.senderName || "U").slice(0, 2).toUpperCase()}
                </div>
              )
            ) : null}
          </div>
        )}

        <div className={`flex items-center gap-1.5 min-w-0 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
          {/* Smoked Quartz Message Card (solid translucent fill for 60fps scrolling) */}
          <div
            className={`relative rounded-2xl px-3.5 py-2.5 min-w-0 max-w-full transition-colors border-t border-l border-r border-b ${
              isOwn
                ? `bg-[var(--msg-out-bg)] quartz-facet border-t-[var(--msg-out-bevel)] border-l-[var(--msg-out-bevel)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] ${
                    isFailed
                      ? "ring-1 ring-[var(--status-danger)]/70"
                      : isSending
                        ? "opacity-75"
                        : ""
                  }`
                : "bg-[var(--msg-in-bg)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)]"
            }`}
          >
            {isGroup && !isOwn && isFirstInCluster && (
              <p className="text-[11px] font-medium text-[var(--text-muted)] mb-1 truncate">
                {message.senderName}
              </p>
            )}

            {/* Quoted Reply */}
            {message.replyTo && (
              <div className="mb-2 pl-3 pr-2.5 py-1.5 rounded-lg bg-[var(--quote-bg)] border-l-2 border-[var(--text-secondary)]/60 text-xs min-w-0">
                <p className="font-mono text-[10px] text-[var(--text-primary)] font-medium truncate">
                  ↳ {message.replyTo.senderName}
                </p>
                <p className="text-[var(--text-secondary)] break-words [overflow-wrap:anywhere] line-clamp-2 mt-0.5">
                  {message.replyTo.content}
                </p>
              </div>
            )}

            {/* Inline Image Attachment */}
            {message.attachment?.type === "image" && (
              <div className="my-1.5 max-w-sm rounded-lg overflow-hidden border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] bg-[var(--quote-bg)]">
                {message.attachment.url ? (
                  <div className="relative group/img">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPreviewImage
                          ? onPreviewImage(message.attachment)
                          : window.open(
                              message.attachment.url,
                              "_blank",
                              "noopener,noreferrer"
                            );
                      }}
                      className="block w-full text-left cursor-pointer"
                    >
                      <img
                        src={message.attachment.url}
                        alt={message.attachment.name || "Uploaded image"}
                        className="max-h-72 w-full object-cover group-hover/img:scale-[1.02] transition-transform duration-300"
                        loading="lazy"
                      />
                      <div className="px-3 py-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-secondary)] border-t border-[var(--bevel-bottom)]">
                        <span title={message.attachment.name} className="truncate">
                          {message.attachment.name}
                        </span>
                        {message.attachment.size && (
                          <span className="shrink-0">{message.attachment.size}</span>
                        )}
                      </div>
                    </button>
                    <span className="pointer-events-none absolute top-2 right-2 p-1.5 rounded-lg bg-[var(--panel-solid)]/90 border border-[var(--bevel-top)] text-[var(--text-primary)] opacity-0 group-hover/img:opacity-100 transition">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </div>
                ) : (
                  <div className="h-32 flex flex-col items-center justify-center gap-2 px-4 text-[var(--text-secondary)]">
                    <Image className="w-5 h-5 opacity-70" />
                    <span className="font-mono text-[10px] uppercase truncate max-w-full">
                      {message.attachment.name}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Document File Card */}
            {message.attachment?.type === "file" && (
              <div className="my-1.5 p-2.5 rounded-lg border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] bg-[var(--quote-bg)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] text-[var(--text-primary)] font-mono text-[9px] font-semibold flex items-center justify-center shrink-0">
                    {getFileExtension(message.attachment.name) || (
                      <FileText className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      title={message.attachment.name}
                      className="text-xs font-medium text-[var(--text-primary)] break-words [overflow-wrap:anywhere]"
                    >
                      {message.attachment.name}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--text-secondary)] mt-0.5">
                      {message.attachment.size || "DOCUMENT"}
                    </p>
                  </div>
                </div>

                {message.attachment.url ? (
                  <a
                    href={message.attachment.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={message.attachment.name}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Download ${message.attachment.name}`}
                    title={`Download ${message.attachment.name}`}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-[var(--text-primary)] text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Download</span>
                  </a>
                ) : (
                  <span className="px-2.5 py-1.5 rounded-lg border border-[var(--bevel-bottom)] text-[var(--text-muted)] text-xs font-mono shrink-0">
                    Pending
                  </span>
                )}
              </div>
            )}

            {/* Message Text Body */}
            {message.content && (
              <p
                className={`text-[15px] leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                  message.content === UNDECRYPTABLE_FALLBACK
                    ? "italic text-[var(--text-muted)] flex items-center gap-1.5"
                    : "text-[var(--text-primary)]"
                }`}
              >
                {message.content === UNDECRYPTABLE_FALLBACK && (
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{message.content}</span>
              </p>
            )}

            {/* Real Reactions */}
            {reactionPills.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {reactionPills.map((pill) => (
                  <span
                    key={pill.key}
                    className="px-2 py-0.5 rounded-full bg-[var(--elevated)] border border-[var(--bevel-bottom)] font-mono text-[11px] text-[var(--text-secondary)]"
                  >
                    {pill.label}
                  </span>
                ))}
              </div>
            )}

            {/* Footer Timestamp + Status Ticks */}
            <div className="mt-1 flex items-center justify-end gap-1.5">
              {message.isEncrypted && (
                <span
                  title="End-to-end encrypted"
                  aria-label="End-to-end encrypted"
                  className="inline-flex text-[var(--text-muted)]"
                >
                  <Lock className="w-2.5 h-2.5" />
                </span>
              )}
              {message.edited && (
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  (edited)
                </span>
              )}
              <span className="font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
                {message.createdAt
                  ? formatMessageTime(message.createdAt, message.timestamp)
                  : message.timestamp}
              </span>
              {renderTicks()}
            </div>
          </div>

          {/* Compact Beveled Action Toolbar */}
          {!isSending && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-[var(--panel-solid)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] transition-opacity duration-150 shrink-0 ${
                touchMenuOpen
                  ? "opacity-100"
                  : "opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto"
              }`}
            >
              {!isFailed && (
                <button
                  type="button"
                  onClick={() => {
                    setTouchMenuOpen(false);
                    onReply(message);
                  }}
                  title="Reply"
                  aria-label="Reply to message"
                  className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition cursor-pointer"
                >
                  <Reply className="w-3.5 h-3.5" />
                </button>
              )}
              {isOwn && !isFailed && message.content && (
                <button
                  type="button"
                  onClick={() => {
                    setTouchMenuOpen(false);
                    onEdit(message);
                  }}
                  title="Edit"
                  aria-label="Edit message"
                  className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              {isOwn && (
                <button
                  type="button"
                  onClick={() => {
                    setTouchMenuOpen(false);
                    onDelete(message.id);
                  }}
                  title="Delete"
                  aria-label="Delete message"
                  className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 p-2 sm:p-1.5 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
