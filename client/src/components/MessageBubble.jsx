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
  const reactionPills = normalizeReactions(message.reactions);

  const renderTicks = () => {
    if (!isOwn) return null;

    if (isSending) {
      return (
        <span title="Sending" aria-label="Sending" className="inline-flex text-[var(--text-secondary)]">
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
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--status-unread-soft)] text-[var(--status-unread)] hover:opacity-90 font-mono text-[10px] font-semibold cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          Retry
        </button>
      );
    }

    if (message.status === "read") {
      return (
        <span title="Read" aria-label="Read" className="inline-flex text-[var(--accent-gold)]">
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
      <span title="Sent" aria-label="Sent" className="inline-flex text-[var(--text-secondary)]">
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
      {/* Floating Card Row on Chronological Left-Aligned Flow */}
      <div
        className={`relative transition-all ${
          isOwn
            ? `border-l-[3px] border-l-[var(--accent-gold)] pl-4 pr-4 py-2.5 bg-[var(--accent-gold-tint)] border border-[var(--border-gold-soft)]/45 rounded-r-xl rounded-l-sm ${
                isFailed
                  ? "ring-1 ring-[var(--status-unread)]/65"
                  : isSending
                    ? "opacity-75"
                    : ""
              }`
            : "rounded-xl border border-[var(--border-specular)] bg-[var(--bg-elevated)]/55 px-4 py-3"
        }`}
      >
        {/* Top Metadata Bar + Hover Action Pill */}
        <div className="flex items-center justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            {isFirstInCluster && !isOwn && (
              <div className="w-6 h-6 rounded-lg bg-[var(--bg-canvas)]/70 border border-[var(--border-specular)] flex items-center justify-center font-mono text-[10px] font-semibold text-[var(--text-primary)] shrink-0">
                {message.senderInitials || (message.senderName || "U").slice(0, 2).toUpperCase()}
              </div>
            )}

            {(isFirstInCluster || isOwn) && (
              <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {message.senderName}
              </span>
            )}

            {isOwn && (
              <span className="px-1.5 py-0.5 rounded bg-[var(--accent-gold-badge)] text-[var(--accent-gold)] font-mono text-[9px] uppercase tracking-wider font-semibold">
                YOU
              </span>
            )}

            <span className="font-mono text-[10px] text-[var(--text-secondary)] tabular-nums">
              {message.timestamp}
            </span>

            {message.edited && (
              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                (edited)
              </span>
            )}

            {renderTicks()}
          </div>

          {!isSending && (
            <div
              onClick={(e) => e.stopPropagation()}
              className={`flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--bg-canvas)]/80 backdrop-blur-md border border-[var(--border-specular)] transition-opacity duration-150 shrink-0 ${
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
                  className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--accent-gold)] transition cursor-pointer"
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
                  className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition cursor-pointer"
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
                  className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--status-unread)] transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Inline Quoted Reply Capsule */}
        {message.replyTo && (
          <div className="mb-2 pl-3 pr-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)]/45 border-l-2 border-[var(--accent-gold)] text-xs">
            <p className="font-mono text-[10px] text-[var(--accent-gold)] font-medium">
              ↳ {message.replyTo.senderName}:
            </p>
            <p className="text-[var(--text-secondary)] truncate mt-0.5">
              {message.replyTo.content}
            </p>
          </div>
        )}

        {/* Inline Image Attachment */}
        {message.attachment?.type === "image" && (
          <div className="my-2 max-w-md rounded-xl overflow-hidden border border-[var(--border-specular)] bg-[var(--bg-canvas)]/40">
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
                  <div className="px-3 py-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-[var(--text-secondary)] border-t border-[var(--border-specular)]">
                    <span title={message.attachment.name} className="truncate">
                      {message.attachment.name}
                    </span>
                    {message.attachment.size && (
                      <span className="shrink-0">{message.attachment.size}</span>
                    )}
                  </div>
                </button>
                <span className="pointer-events-none absolute top-2 right-2 p-1.5 rounded-lg bg-black/60 backdrop-blur-md text-white opacity-0 group-hover/img:opacity-100 transition">
                  <Maximize2 className="w-3.5 h-3.5" />
                </span>
              </div>
            ) : (
              <div className="h-36 flex flex-col items-center justify-center gap-2 px-4 text-[var(--text-secondary)]">
                <Image className="w-5 h-5 opacity-70" />
                <span className="font-mono text-[10px] uppercase truncate max-w-full">
                  {message.attachment.name}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Document Card (Unclipped Name + Size + Download Action) */}
        {message.attachment?.type === "file" && (
          <div className="my-2 p-3 rounded-xl border border-[var(--border-specular)] bg-[var(--bg-canvas)]/45 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-[var(--accent-gold-badge)] border border-[var(--border-gold-soft)] text-[var(--accent-gold)] font-mono text-[9px] font-bold flex items-center justify-center shrink-0">
                {getFileExtension(message.attachment.name) || (
                  <FileText className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  title={message.attachment.name}
                  className="text-xs font-medium text-[var(--text-primary)] break-all sm:break-words"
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
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] hover:bg-[var(--accent-gold-badge)] text-[var(--accent-gold)] text-xs font-medium inline-flex items-center gap-1.5 shrink-0 transition"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </a>
            ) : (
              <span className="px-2.5 py-1.5 rounded-lg border border-[var(--border-specular)] text-[var(--text-muted)] text-xs font-mono shrink-0">
                Pending
              </span>
            )}
          </div>
        )}

        {/* Message Body */}
        {message.content && (
          <p className="text-sm leading-relaxed text-[var(--text-primary)] whitespace-pre-wrap break-words">
            {message.content}
          </p>
        )}

        {/* Real Reactions (Rendered only if present in real data) */}
        {reactionPills.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {reactionPills.map((pill) => (
              <span
                key={pill.key}
                className="px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-specular)] font-mono text-[11px] text-[var(--text-secondary)]"
              >
                {pill.label}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
