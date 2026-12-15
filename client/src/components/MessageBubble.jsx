import { Check, CheckCheck, FileText, Download, Image, Reply, Pencil, Trash2 } from "lucide-react";

export default function MessageBubble({
  message,
  isOwn,
  isGroup,
  onReply,
  onEdit,
  onDelete,
}) {
  const renderTicks = () => {
    if (!isOwn) return null;

    if (message.status === "read") {
      return (
        <span title="Read" aria-label="Read" className="inline-flex">
          <CheckCheck className="w-3.5 h-3.5 text-[#FF5722]" />
        </span>
      );
    }

    if (message.status === "delivered") {
      return (
        <span title="Delivered" aria-label="Delivered" className="inline-flex">
          <CheckCheck className="w-3.5 h-3.5 text-[#111110]/55" />
        </span>
      );
    }

    return (
      <span title="Sent" aria-label="Sent" className="inline-flex">
        <Check className="w-3.5 h-3.5 text-[#111110]/55" />
      </span>
    );
  };

  return (
    <div className={`group flex items-end gap-2.5 ${isOwn ? "justify-end" : "justify-start"}`}>
      {isGroup && !isOwn && (
        <div className="w-7 h-7 rounded-[8px] bg-[#161614] border border-[#282825] flex items-center justify-center font-mono text-[10px] text-[#F4F1EA] shrink-0 mb-1">
          {message.senderInitials}
        </div>
      )}

      <div className={`relative max-w-[82%] sm:max-w-[68%] flex flex-col ${isOwn ? "items-end" : "items-start"}`}>
        {/* Floating Minimal Hover Action Toolbar */}
        <div
          className={`hidden sm:flex items-center gap-0.5 px-1 py-0.5 rounded-lg bg-[#161614] border border-[#282825] opacity-0 group-hover:opacity-100 transition mb-1 ${
            isOwn ? "self-end" : "self-start"
          }`}
        >
          <button
            onClick={() => onReply(message)}
            title="Reply"
            className="p-1 text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            <Reply className="w-3.5 h-3.5" />
          </button>
          {isOwn && (
            <>
              {message.content && (
                <button
                  onClick={() => onEdit(message)}
                  title="Edit"
                  className="p-1 text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => onDelete(message.id)}
                title="Delete"
                className="p-1 text-[#8E8D86] hover:text-[#FF5722] cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>

        {isGroup && !isOwn && (
          <span className="text-[11px] font-medium text-[#8E8D86] mb-1 ml-1">
            {message.senderName}
          </span>
        )}

        {/* Bubble Surface: Bone White Outgoing vs Matte Graphite Incoming */}
        <div
          className={`rounded-xl px-4 py-2.5 text-sm leading-relaxed ${
            isOwn
              ? "bg-[#F4F1EA] text-[#111110]"
              : "bg-[#1E1E1B] text-[#F4F1EA] border border-[#282825]"
          }`}
        >
          {message.replyTo && (
            <div
              className={`mb-2 pl-2.5 py-1 border-l-2 border-[#FF5722] rounded-r text-xs ${
                isOwn ? "bg-black/5 text-[#111110]/80" : "bg-[#161614] text-[#8E8D86]"
              }`}
            >
              <p className="font-semibold text-[11px]">{message.replyTo.senderName}</p>
              <p className="truncate">{message.replyTo.content}</p>
            </div>
          )}

          {message.attachment?.type === "image" && (
            <div
              className={`mb-2 rounded-lg overflow-hidden border ${
                isOwn ? "border-black/10 bg-black/5" : "border-[#282825] bg-[#161614]"
              }`}
            >
              {message.attachment.url ? (
                <a
                  href={message.attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <img
                    src={message.attachment.url}
                    alt={message.attachment.name || "Uploaded image"}
                    className="max-h-64 w-full sm:w-72 object-cover"
                    loading="lazy"
                  />
                  <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 font-mono text-[10px] opacity-70">
                    <span className="truncate">{message.attachment.name}</span>
                    {message.attachment.size && <span className="shrink-0">{message.attachment.size}</span>}
                  </div>
                </a>
              ) : (
                <div className="h-36 w-full sm:w-64 flex flex-col items-center justify-center gap-2 bg-dot-grid px-4">
                  <Image className="w-6 h-6 text-[#8E8D86]" />
                  <span className="font-mono text-[10px] uppercase text-[#8E8D86] truncate max-w-full">
                    {message.attachment.name}
                  </span>
                </div>
              )}
            </div>
          )}

          {message.attachment?.type === "file" && (
            <div
              className={`mb-2 p-2.5 rounded-lg border flex items-center justify-between gap-3 ${
                isOwn
                  ? "border-black/15 bg-black/5 text-[#111110]"
                  : "border-[#282825] bg-[#161614] text-[#F4F1EA]"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <FileText className="w-4 h-4 text-[#FF5722] shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-medium truncate">{message.attachment.name}</p>
                  <p className="font-mono text-[10px] opacity-65">{message.attachment.size}</p>
                </div>
              </div>
              {message.attachment.url ? (
                <a
                  href={message.attachment.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={message.attachment.name}
                  aria-label="Download file"
                  className="p-1.5 rounded-md border border-current/15 hover:opacity-75 cursor-pointer shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                </a>
              ) : (
                <span
                  aria-label="Download file"
                  className="p-1.5 rounded-md border border-current/15 opacity-50 shrink-0"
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
            className={`mt-1.5 flex items-center justify-end gap-1.5 font-mono text-[10px] ${
              isOwn ? "text-[#111110]/60" : "text-[#8E8D86]"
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
