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

function getBubbleRadiusClass(isOwn, isFirstInCluster, isLastInCluster) {
  if (isFirstInCluster && isLastInCluster) {
    return isOwn ? "rounded-2xl rounded-br-md" : "rounded-2xl rounded-bl-md";
  }
  if (isFirstInCluster && !isLastInCluster) {
    return isOwn ? "rounded-2xl rounded-br-md" : "rounded-2xl rounded-bl-md";
  }
  if (!isFirstInCluster && !isLastInCluster) {
    return isOwn ? "rounded-2xl rounded-r-md" : "rounded-2xl rounded-l-md";
  }
  return isOwn
    ? "rounded-2xl rounded-tr-md rounded-br-sm"
    : "rounded-2xl rounded-tl-md rounded-bl-sm";
}

export default function MessageBubble({
  message,
  isOwn,
  isGroup,
  isFirstInCluster = true,
  isLastInCluster = true,
  onReply,
  onEdit,
  onDelete,
  onRetry,
  onPreviewImage,
}) {
  const showAvatar = isGroup && !isOwn && isLastInCluster;
  const reserveAvatarSpace = isGroup && !isOwn && !isLastInCluster;
  const showSenderName = isGroup && !isOwn && isFirstInCluster;
  const radiusClass = getBubbleRadiusClass(isOwn, isFirstInCluster, isLastInCluster);
  const isSending = message.status === "sending";
  const isFailed = message.status === "failed";

  const renderTicks = () => {
    if (!isOwn) return null;

    if (isSending) {
      return (
        <span title="Sending" aria-label="Sending" className="inline-flex">
          <Clock className="w-3 h-3 opacity-70" />
        </span>
      );
    }

    if (isFailed) {
      return (
        <button
          type="button"
          onClick={() => onRetry?.(message)}
          title="Failed to send. Click to retry."
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--status-unread)]/20 text-[var(--status-unread)] hover:bg-[var(--status-unread)]/30 font-mono text-[10px] font-semibold transition cursor-pointer"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          Retry
        </button>
      );
    }

    if (message.status === "read") {
      return (
        <span title="Read" aria-label="Read" className="inline-flex">
          <CheckCheck className="w-3.5 h-3.5 text-[#5EEAD4]" />
        </span>
      );
    }

    if (message.status === "delivered") {
      return (
        <span title="Delivered" aria-label="Delivered" className="inline-flex">
          <CheckCheck className="w-3.5 h-3.5 opacity-70" />
        </span>
      );
    }

    return (
      <span title="Sent" aria-label="Sent" className="inline-flex">
        <Check className="w-3.5 h-3.5 opacity-70" />
      </span>
    );
  };

  return (
    <div
      className={`animate-msg-in group flex items-end gap-2.5 ${
        isOwn ? "justify-end" : "justify-start"
      } ${isFirstInCluster ? "mt-3.5 first:mt-0" : "mt-1"}`}
    >
      {showAvatar && (
        <div className="w-7 h-7 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center font-mono text-[10px] font-semibold text-[var(--text-primary)] shrink-0 mb-0.5">
          {message.senderInitials}
        </div>
      )}
      {reserveAvatarSpace && <div className="w-7 shrink-0" />}

      <div
        className={`relative max-w-[84%] sm:max-w-[68%] flex flex-col ${
          isOwn ? "items-end" : "items-start"
        }`}
      >
        {/* Sleek Floating Pill Hover Action Toolbar */}
        {!isSending && (
          <div
            className={`hidden sm:flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[var(--bg-elevated)]/95 backdrop-blur-md border border-[var(--border-strong)] shadow-md opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto transition-all duration-150 mb-1 ${
              isOwn ? "self-end" : "self-start"
            }`}
          >
            {!isFailed && (
              <button
                type="button"
                onClick={() => onReply(message)}
                title="Reply"
                className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--accent-teal)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
              >
                <Reply className="w-3.5 h-3.5" />
              </button>
            )}
            {isOwn && (
              <>
                {!isFailed && message.content && (
                  <button
                    type="button"
                    onClick={() => onEdit(message)}
                    title="Edit"
                    className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDelete(message.id)}
                  title="Delete"
                  className="p-1.5 rounded-full text-[var(--text-secondary)] hover:text-[var(--status-unread)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </>
            )}
          </div>
        )}

        {showSenderName && (
          <span className="text-[11px] font-medium text-[var(--text-secondary)] mb-1 ml-1">
            {message.senderName}
          </span>
        )}

        {/* Message Bubble */}
        <div
          style={
            isOwn
              ? {
                  background: "var(--bubble-out-bg)",
                  color: "var(--bubble-out-text)",
                }
              : {
                  backgroundColor: "var(--bubble-in-bg)",
                  color: "var(--bubble-in-text)",
                }
          }
          className={`${radiusClass} px-4 py-2.5 text-sm leading-relaxed transition-all ${
            isOwn
              ? isFailed
                ? "shadow-sm ring-1 ring-[var(--status-unread)]/70"
                : isSending
                  ? "shadow-sm opacity-90"
                  : "shadow-sm"
              : "border border-[var(--border-subtle)] shadow-xs"
          }`}
        >
          {message.replyTo && (
            <div
              className={`mb-2 pl-2.5 pr-2 py-1.5 border-l-2 border-[var(--accent-teal)] rounded-lg text-xs ${
                isOwn
                  ? "bg-black/20 text-white/85"
                  : "bg-[var(--bg-panel)]/70 text-[var(--text-secondary)]"
              }`}
            >
              <p className="font-semibold text-[11px]">{message.replyTo.senderName}</p>
              <p className="truncate opacity-85">{message.replyTo.content}</p>
            </div>
          )}

          {message.attachment?.type === "image" && (
            <div
              className={`mb-2 rounded-xl overflow-hidden border ${
                isOwn
                  ? "border-white/15 bg-black/15"
                  : "border-[var(--border-subtle)] bg-[var(--bg-panel)]"
              }`}
            >
              {message.attachment.url ? (
                <div className="relative group/img">
                  <button
                    type="button"
                    onClick={() =>
                      onPreviewImage
                        ? onPreviewImage(message.attachment)
                        : window.open(message.attachment.url, "_blank", "noopener,noreferrer")
                    }
                    className="block w-full text-left cursor-pointer"
                  >
                    <div className="overflow-hidden">
                      <img
                        src={message.attachment.url}
                        alt={message.attachment.name || "Uploaded image"}
                        className="max-h-64 w-full sm:w-72 object-cover group-hover/img:scale-[1.03] transition-transform duration-300"
                        loading="lazy"
                      />
                    </div>
                    <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 font-mono text-[10px] opacity-80">
                      <span className="truncate">{message.attachment.name}</span>
                      {message.attachment.size && (
                        <span className="shrink-0">{message.attachment.size}</span>
                      )}
                    </div>
                  </button>
                  <span className="pointer-events-none absolute top-2 right-2 p-1.5 rounded-lg bg-black/55 backdrop-blur-md text-white opacity-0 group-hover/img:opacity-100 transition">
                    <Maximize2 className="w-3.5 h-3.5" />
                  </span>
                </div>
              ) : (
                <div className="h-36 w-full sm:w-64 flex flex-col items-center justify-center gap-2 bg-dot-grid px-4">
                  <Image className="w-6 h-6 opacity-60" />
                  <span className="font-mono text-[10px] uppercase opacity-75 truncate max-w-full">
                    {message.attachment.name}
                  </span>
                </div>
              )}
            </div>
          )}

          {message.attachment?.type === "file" && (
            <div
              className={`mb-2 p-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                isOwn
                  ? "border-white/15 bg-black/15 text-white"
                  : "border-[var(--border-subtle)] bg-[var(--bg-panel)] text-[var(--text-primary)]"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg font-mono text-[9px] font-bold flex items-center justify-center shrink-0 ${
                    isOwn
                      ? "bg-white/15 text-white"
                      : "bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]"
                  }`}
                >
                  {getFileExtension(message.attachment.name) || (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{message.attachment.name}</p>
                  <p className="font-mono text-[10px] opacity-70">{message.attachment.size}</p>
                </div>
              </div>
              {message.attachment.url ? (
                <a
                  href={message.attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={message.attachment.name}
                  aria-label="Download file"
                  className="p-1.5 rounded-lg border border-current/20 hover:bg-white/10 transition cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span
                  aria-label="Download file"
                  className="p-1.5 rounded-lg border border-current/15 opacity-50 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                </span>
              )}
            </div>
          )}

          {message.content && (
            <p className="whitespace-pre-wrap break-words">{message.content}</p>
          )}

          <div
            style={isOwn ? { color: "var(--bubble-out-muted)" } : undefined}
            className={`mt-1.5 flex items-center justify-end gap-1.5 font-mono text-[10px] ${
              isOwn ? "" : "text-[var(--text-secondary)]"
            }`}
          >
            {message.edited && <span>(edited)</span>}
            <span>{message.timestamp}</span>
            {renderTicks()}
          </div>
        </div>
      </div>
    </div>
  );
}
