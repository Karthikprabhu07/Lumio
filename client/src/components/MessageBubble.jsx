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
} from "lucide-react";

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
  const reactionTags = normalizeReactions(message.reactions);

  const renderTicks = () => {
    if (!isOwn) return null;

    if (isSending) {
      return (
        <span title="Sending" aria-label="Sending" className="inline-flex text-[var(--ink-muted)]">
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
          className="hanko-seal bg-[var(--seal-tint)] inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[10px] font-semibold cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          Retry
        </button>
      );
    }

    if (message.status === "read") {
      return (
        <span title="Read" aria-label="Read" className="inline-flex text-[var(--seal)]">
          <CheckCheck className="w-3.5 h-3.5" />
        </span>
      );
    }

    if (message.status === "delivered") {
      return (
        <span title="Delivered" aria-label="Delivered" className="inline-flex text-[var(--ink-muted)]">
          <CheckCheck className="w-3.5 h-3.5" />
        </span>
      );
    }

    return (
      <span title="Sent" aria-label="Sent" className="inline-flex text-[var(--ink-muted)]">
        <Check className="w-3.5 h-3.5" />
      </span>
    );
  };

  return (
    <article
      onClick={() => setTouchMenuOpen((prev) => !prev)}
      className={`animate-msg-in group relative w-full ${
        isFirstInCluster ? "mt-3.5 first:mt-0" : "mt-1.5"
      }`}
    >
      {/* Ruled Notebook Entry Card (Zero Speech Bubbles) */}
      <div
        className={`relative transition-colors ${
          isOwn
            ? `border border-[var(--divider)] border-l-[3px] border-l-[var(--seal)] bg-[var(--elevated)] rounded-r-lg rounded-l-sm pl-4 pr-4 py-3 ${
                isFailed
                  ? "border-[var(--seal)]"
                  : isSending
                    ? "opacity-75"
                    : ""
              }`
            : "rounded-lg bg-[var(--surface)] border border-[var(--border)] px-4 py-3"
        }`}
      >
        {/* Entry Metadata Row (Avatar + Name + Stamp + Right-Aligned Timestamp + Hover Toolbar) */}
        <div className="flex items-center justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2 min-w-0">
            {isFirstInCluster && !isOwn && (
              <div className="w-6 h-6 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex items-center justify-center font-mono text-[10px] font-semibold text-[var(--ink)] shrink-0">
                {message.senderInitials || (message.senderName || "U").slice(0, 2).toUpperCase()}
              </div>
            )}

            {(isFirstInCluster || isOwn) && (
              <span className="text-xs font-semibold text-[var(--ink)] truncate">
                {message.senderName}
              </span>
            )}

            {isOwn && (
              <span className="hanko-seal bg-[var(--seal-tint)] px-1.5 py-0.5 rounded-sm text-[9px] font-semibold shrink-0">
                YOU
              </span>
            )}

            {message.edited && (
              <span className="font-mono text-[10px] text-[var(--ink-muted)] shrink-0">
                (edited)
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isSending && (
              <div
                onClick={(e) => e.stopPropagation()}
                className={`flex items-center gap-0.5 px-1 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] transition-opacity duration-150 ${
                  touchMenuOpen
                    ? "opacity-100"
                    : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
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
                    className="p-1 rounded-sm text-[var(--ink-muted)] hover:text-[var(--seal)] transition-colors cursor-pointer"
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
                    className="p-1 rounded-sm text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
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
                    className="p-1 rounded-sm text-[var(--ink-muted)] hover:text-[var(--seal)] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            <span className="font-mono text-[10px] text-[var(--ink-muted)] tabular-nums">
              {message.timestamp}
            </span>
            {renderTicks()}
          </div>
        </div>

        {/* Quoted Margin-Note Reply */}
        {message.replyTo && (
          <div className="mb-2 border-l-2 border-[var(--seal)] pl-3 py-0.5 text-xs opacity-80">
            <p className="font-mono text-[10px] uppercase text-[var(--seal)] font-semibold">
              ↳ {message.replyTo.senderName}
            </p>
            <p className="text-[var(--ink)] truncate mt-0.5">
              {message.replyTo.content}
            </p>
          </div>
        )}

        {/* Inline Image Framed with 1px Paper Mat Border */}
        {message.attachment?.type === "image" && (
          <figure className="my-2 max-w-md p-1.5 border border-[var(--border)] bg-[var(--surface)] rounded-md">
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
                    className="max-h-72 w-full object-cover rounded-sm border border-[var(--divider)]"
                    loading="lazy"
                  />
                </button>
                <span className="pointer-events-none absolute top-2 right-2 p-1 rounded-sm bg-[var(--surface)] border border-[var(--border)] text-[var(--ink)] opacity-0 group-hover/img:opacity-100 transition-opacity">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </div>
            ) : (
              <div className="h-36 flex flex-col items-center justify-center gap-2 px-4 text-[var(--ink-muted)] border border-[var(--divider)]">
                <Image className="w-5 h-5 opacity-70" />
                <span className="font-mono text-[10px] uppercase truncate max-w-full">
                  {message.attachment.name}
                </span>
              </div>
            )}
            <figcaption className="pt-1.5 px-1 flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--ink-muted)]">
              <span title={message.attachment.name} className="truncate">
                {message.attachment.name}
              </span>
              {message.attachment.size && (
                <span className="shrink-0 tabular-nums">{message.attachment.size}</span>
              )}
            </figcaption>
          </figure>
        )}

        {/* Structured Hairline Ticket Attachment Card */}
        {message.attachment?.type === "file" && (
          <div className="my-2 p-3 rounded-md border border-[var(--border)] bg-[var(--canvas)]/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--slate-accent)] font-mono text-[10px] font-semibold flex items-center justify-center shrink-0">
                {getFileExtension(message.attachment.name) || (
                  <FileText className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  title={message.attachment.name}
                  className="text-xs font-medium text-[var(--ink)] break-words"
                >
                  {message.attachment.name}
                </p>
                <p className="font-mono text-[10px] text-[var(--ink-muted)] mt-0.5 tabular-nums">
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
                className="px-2.5 py-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--seal)] hover:text-[var(--seal)] text-[var(--ink)] text-xs font-mono uppercase inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            ) : (
              <span className="px-2.5 py-1.5 rounded-md border border-[var(--divider)] text-[var(--ink-muted)] text-xs font-mono uppercase shrink-0">
                Pending
              </span>
            )}
          </div>
        )}

        {/* Message Body */}
        {message.content && (
          <p className="text-sm leading-relaxed text-[var(--ink)] whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )}

        {/* Real Reactions (only when present in data) */}
        {reactionTags.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {reactionTags.map((tag) => (
              <span
                key={tag.key}
                className="px-2 py-0.5 rounded-sm bg-[var(--surface)] border border-[var(--border)] font-mono text-[10px] text-[var(--ink-muted)]"
              >
                {tag.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
