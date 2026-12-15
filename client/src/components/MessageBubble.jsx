import { useState } from "react";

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
        const label = item.label || item.emoji || item.symbol || "";
        const count = item.count ?? item.total ?? 1;
        return {
          key: item.id || label || idx,
          label: `${label ? `${label} ` : ""}+${count}`.trim(),
        };
      })
      .filter((r) => r.label);
  }
  if (typeof reactions === "object") {
    return Object.entries(reactions)
      .filter(([, count]) => Number(count) > 0)
      .map(([key, count]) => ({
        key,
        label: `+${count}`,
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
  const [touchActionsOpen, setTouchActionsOpen] = useState(false);

  const isSending = message.status === "sending";
  const isFailed = message.status === "failed";
  const reactionTags = normalizeReactions(message.reactions);

  const renderGutterStatus = () => {
    if (!isOwn) return null;

    if (isSending) {
      return (
        <span
          title="Sending"
          aria-label="Sending"
          className="font-mono text-[10px] tracking-[0.04em] text-[var(--ink-2)]"
        >
          ···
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
          title="Failed to send. Retry."
          className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--signal)] underline underline-offset-2 font-semibold cursor-pointer"
        >
          RETRY
        </button>
      );
    }

    if (message.status === "read") {
      return (
        <span
          title="Read"
          aria-label="Read"
          className="font-mono text-[11px] tracking-[-0.15em] text-[var(--signal)] font-medium"
        >
          ✓✓
        </span>
      );
    }

    if (message.status === "delivered") {
      return (
        <span
          title="Delivered"
          aria-label="Delivered"
          className="font-mono text-[11px] tracking-[-0.15em] text-[var(--ink-2)]"
        >
          ✓✓
        </span>
      );
    }

    return (
      <span
        title="Sent"
        aria-label="Sent"
        className="font-mono text-[11px] text-[var(--ink-2)]"
      >
        ✓
      </span>
    );
  };

  return (
    <article
      onClick={() => setTouchActionsOpen((prev) => !prev)}
      className={`group px-3 sm:px-6 grid grid-cols-[72px_1fr] sm:grid-cols-[88px_1fr] gap-3 sm:gap-4 items-start ${
        isFirstInCluster ? "mt-5 first:mt-0" : "mt-1.5"
      }`}
    >
      {/* Left Metadata Gutter (88px on sm+) */}
      <div className="pt-[3px] flex flex-col items-start gap-1 select-none min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <time className="font-mono text-[11px] leading-[1.4] tracking-[0.04em] text-[var(--ink-2)] tabular-nums">
            {message.timestamp}
          </time>
          {renderGutterStatus()}
        </div>

        {/* Hover / Focus / Touch Actions Row in Gutter */}
        {!isSending && (
          <div
            onClick={(e) => e.stopPropagation()}
            className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[10px] uppercase tracking-[0.06em] transition-opacity duration-150 ${
              touchActionsOpen
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
            }`}
          >
            {!isFailed && (
              <button
                type="button"
                onClick={() => {
                  setTouchActionsOpen(false);
                  onReply(message);
                }}
                className="text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
              >
                REPLY
              </button>
            )}
            {isOwn && !isFailed && message.content && (
              <button
                type="button"
                onClick={() => {
                  setTouchActionsOpen(false);
                  onEdit(message);
                }}
                className="text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
              >
                EDIT
              </button>
            )}
            {isOwn && (
              <button
                type="button"
                onClick={() => {
                  setTouchActionsOpen(false);
                  onDelete(message.id);
                }}
                className="text-[var(--ink-2)] hover:text-[var(--signal)] cursor-pointer"
              >
                DEL
              </button>
            )}
          </div>
        )}
      </div>

      {/* Right Manuscript Column */}
      <div
        className={`min-w-0 ${
          isOwn ? "animate-type-set" : "animate-entry-in"
        }`}
      >
        {isFirstInCluster && (
          <div className="mb-1 flex items-center gap-2">
            {isOwn ? (
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink)] border-b-2 border-[var(--signal)] pb-[1px]">
                YOU
              </span>
            ) : (
              <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                {message.senderName}
              </span>
            )}
          </div>
        )}

        <div
          className={`min-w-0 ${
            isOwn ? "border-l-2 border-[var(--signal)] pl-3.5" : ""
          }`}
        >
          {/* Quoted Reply Thread Line */}
          {message.replyTo && (
            <div className="mb-2 pl-3 border-l border-[var(--ink-2)] max-w-[64ch]">
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                ↳ {message.replyTo.senderName}
              </p>
              <p
                title={message.replyTo.content}
                className="font-serif-ledger italic text-[15px] leading-[1.45] text-[var(--ink-2)] truncate mt-0.5"
              >
                {message.replyTo.content}
              </p>
            </div>
          )}

          {/* Inline Image Attachment */}
          {message.attachment?.type === "image" && (
            <figure className="my-1.5 max-w-sm border border-[var(--rule)] rounded-[2px] bg-[var(--paper)] p-1.5">
              {message.attachment.url ? (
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
                    className="max-h-72 w-full object-cover rounded-[2px] border border-[var(--rule)]"
                    loading="lazy"
                  />
                </button>
              ) : (
                <div className="h-32 flex items-center justify-center border border-[var(--rule)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                  [IMAGE UNAVAILABLE]
                </div>
              )}
              <figcaption className="pt-1.5 px-0.5 flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink-2)]">
                <span title={message.attachment.name} className="truncate">
                  {message.attachment.name}
                </span>
                {message.attachment.size && (
                  <span className="shrink-0 tabular-nums">
                    {message.attachment.size}
                  </span>
                )}
              </figcaption>
            </figure>
          )}

          {/* Ruled File Attachment Box */}
          {message.attachment?.type === "file" && (
            <div className="my-1.5 max-w-[54ch] border border-[var(--rule-strong)] rounded-[2px] bg-[var(--paper)] px-3 py-2 flex items-center justify-between gap-3">
              <div className="flex items-baseline gap-2.5 min-w-0">
                <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink)] font-medium shrink-0">
                  [{getFileExtension(message.attachment.name)}]
                </span>
                <span
                  title={message.attachment.name}
                  className="font-serif-ledger text-[15px] text-[var(--ink)] truncate"
                >
                  {message.attachment.name}
                </span>
                {message.attachment.size && (
                  <span className="font-mono text-[11px] text-[var(--ink-2)] tabular-nums shrink-0">
                    {message.attachment.size}
                  </span>
                )}
              </div>

              {message.attachment.url ? (
                <a
                  href={message.attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={message.attachment.name}
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] hover:underline underline-offset-4 shrink-0"
                >
                  DOWNLOAD
                </a>
              ) : (
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] shrink-0">
                  PENDING
                </span>
              )}
            </div>
          )}

          {/* Body Text */}
          {message.deleted ? (
            <p className="font-serif-ledger italic text-[18px] leading-[1.55] max-w-[68ch] text-[var(--ink-2)]">
              Entry deleted.
            </p>
          ) : (
            message.content && (
              <p
                className={`font-serif-ledger text-[18px] leading-[1.55] max-w-[68ch] whitespace-pre-wrap break-words ${
                  isSending
                    ? "text-[var(--ink-2)]"
                    : message.edited
                      ? "italic text-[var(--ink-2)]"
                      : "text-[var(--ink)]"
                }`}
              >
                {message.content}
              </p>
            )
          )}

          {/* Edited / Reactions / Failed Metadata Line */}
          {(message.edited || isFailed || reactionTags.length > 0) && (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              {message.edited && (
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] italic text-[var(--ink-2)]">
                  EDITED
                </span>
              )}
              {isFailed && (
                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--signal)]">
                  FAILED TO SEND
                </span>
              )}
              {reactionTags.map((tag) => (
                <span
                  key={tag.key}
                  className="px-1.5 py-0.5 border border-[var(--rule)] rounded-[2px] font-mono text-[10px] text-[var(--ink-2)]"
                >
                  {tag.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
