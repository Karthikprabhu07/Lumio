import { useEffect, useRef, useState } from "react";
import { Paperclip, Image, ArrowUp, X, FileText } from "lucide-react";

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const ALLOWED_FILE_TYPES = new Set([
  ...ALLOWED_IMAGE_TYPES,
  "application/pdf",
  "text/plain",
  "text/markdown",
  "text/csv",
  "application/json",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MessageComposer({
  conversationId,
  recipientName,
  replyingTo,
  editingMessage,
  onCancelContext,
  onSendMessage,
  onTyping,
  onStopTyping,
}) {
  const [text, setText] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const fileInputRef = useRef(null);
  const imageInputRef = useRef(null);
  const stopTypingTimerRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const onStopTypingRef = useRef(onStopTyping);
  onStopTypingRef.current = onStopTyping;

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.content || "");
      setSelectedFile(null);
      setError("");
    }
  }, [editingMessage]);

  useEffect(() => {
    setSelectedFile(null);
    setError("");
    return () => {
      if (stopTypingTimerRef.current) {
        clearTimeout(stopTypingTimerRef.current);
      }
      lastTypingEmitRef.current = 0;
      onStopTypingRef.current?.();
    };
  }, [conversationId, recipientName]);

  const scheduleStopTyping = () => {
    if (stopTypingTimerRef.current) {
      clearTimeout(stopTypingTimerRef.current);
    }
    stopTypingTimerRef.current = setTimeout(() => {
      lastTypingEmitRef.current = 0;
      onStopTypingRef.current?.();
    }, 2200);
  };

  const handleChange = (e) => {
    const value = e.target.value;
    setText(value);

    if (editingMessage) return;

    if (!value.trim()) {
      if (stopTypingTimerRef.current) {
        clearTimeout(stopTypingTimerRef.current);
      }
      lastTypingEmitRef.current = 0;
      onStopTypingRef.current?.();
      return;
    }

    const now = Date.now();
    if (now - lastTypingEmitRef.current > 1400) {
      lastTypingEmitRef.current = now;
      onTyping?.();
    }
    scheduleStopTyping();
  };

  const handleFileChosen = (e, imageOnly = false) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError("");

    const allowedSet = imageOnly ? ALLOWED_IMAGE_TYPES : ALLOWED_FILE_TYPES;
    if (!allowedSet.has(file.type)) {
      setError(
        imageOnly
          ? "Only JPG, PNG, WebP, or GIF images are allowed."
          : "Unsupported file type. Allowed: images, PDF, TXT, MD, CSV, DOCX, XLSX, JSON."
      );
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setError("File exceeds the 5 MB maximum upload limit.");
      return;
    }

    if (editingMessage) {
      onCancelContext?.();
    }
    setSelectedFile(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = text.trim();
    const fileToSend = editingMessage ? null : selectedFile;
    if ((!trimmed && !fileToSend) || sending) return;

    if (stopTypingTimerRef.current) {
      clearTimeout(stopTypingTimerRef.current);
    }
    lastTypingEmitRef.current = 0;
    onStopTypingRef.current?.();

    setError("");
    setSending(true);
    try {
      await onSendMessage({ text: trimmed, file: fileToSend });
      setText("");
      setSelectedFile(null);
    } catch (err) {
      setError(err.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const canSend = Boolean(text.trim() || (selectedFile && !editingMessage)) && !sending;

  return (
    <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4 border-t border-[#282825] bg-[#0F0F0E] shrink-0">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".pdf,.txt,.md,.csv,.docx,.xlsx,.json,image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => handleFileChosen(e, false)}
      />
      <input
        ref={imageInputRef}
        type="file"
        className="hidden"
        accept="image/jpeg,image/png,image/webp,image/gif"
        onChange={(e) => handleFileChosen(e, true)}
      />

      {error && (
        <div className="mb-2 px-3 py-2 rounded-lg bg-[#161614] border border-[#FF5722]/70 text-xs text-[#F4F1EA] flex items-center justify-between gap-2">
          <span>
            <span className="font-mono text-[10px] uppercase text-[#FF5722] mr-2">ERR</span>
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {(replyingTo || editingMessage) && (
        <div className="mb-2 px-3 py-2 rounded-lg bg-[#161614] border border-[#282825] border-l-2 border-l-[#FF5722] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase text-[#FF5722]">
              {editingMessage ? "Editing Message" : `Replying to ${replyingTo.senderName}`}
            </p>
            <p className="text-xs text-[#8E8D86] truncate">
              {editingMessage
                ? editingMessage.content
                : replyingTo.content || replyingTo.attachment?.name || "Attachment"}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onCancelContext();
              if (editingMessage) setText("");
            }}
            className="p-1 text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {selectedFile && !editingMessage && (
        <div className="mb-2 px-3 py-2 rounded-lg bg-[#161614] border border-[#282825] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {ALLOWED_IMAGE_TYPES.has(selectedFile.type) ? (
              <Image className="w-4 h-4 text-[#FF5722] shrink-0" />
            ) : (
              <FileText className="w-4 h-4 text-[#FF5722] shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F4F1EA] truncate">
                {selectedFile.name}
              </p>
              <p className="font-mono text-[10px] text-[#8E8D86]">
                {formatBytes(selectedFile.size)} •{" "}
                {sending ? "UPLOADING TO CLOUDINARY..." : "READY TO SEND"}
              </p>
            </div>
          </div>
          {!sending && (
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              className="p-1 text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="flex items-end gap-2 bg-[#161614] border border-[#282825] focus-within:border-[#F4F1EA]/50 rounded-xl px-3 py-2 transition"
      >
        <div className="flex items-center gap-1 pb-0.5">
          <button
            type="button"
            disabled={sending}
            onClick={() => fileInputRef.current?.click()}
            title="Attach file (max 5 MB)"
            aria-label="Attach file"
            className="p-1.5 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] hover:bg-[#1E1E1B] disabled:opacity-40 transition cursor-pointer"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={sending}
            onClick={() => imageInputRef.current?.click()}
            title="Upload image (max 5 MB)"
            aria-label="Upload image"
            className="p-1.5 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] hover:bg-[#1E1E1B] disabled:opacity-40 transition cursor-pointer"
          >
            <Image className="w-4 h-4" />
          </button>
        </div>

        <textarea
          rows={1}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={`Write to ${recipientName}...`}
          className="flex-1 bg-transparent text-sm text-[#F4F1EA] placeholder:text-[#8E8D86] resize-none max-h-28 py-1.5 focus:outline-none"
        />

        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className="w-9 h-9 rounded-lg bg-[#F4F1EA] hover:bg-white disabled:opacity-30 text-[#111110] flex items-center justify-center transition cursor-pointer shrink-0"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}
