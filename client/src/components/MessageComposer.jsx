import { useEffect, useRef, useState } from "react";
import { Paperclip, Image, X, FileText, Loader2 } from "lucide-react";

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
  const textareaRef = useRef(null);
  const stopTypingTimerRef = useRef(null);
  const lastTypingEmitRef = useRef(0);
  const onStopTypingRef = useRef(onStopTyping);
  onStopTypingRef.current = onStopTyping;

  useEffect(() => {
    if (editingMessage) {
      setText(editingMessage.content || "");
      setSelectedFile(null);
      setError("");
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.style.height = "auto";
          textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 128)}px`;
        }
      });
    }
  }, [editingMessage]);

  useEffect(() => {
    setSelectedFile(null);
    setError("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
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

    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;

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

    // Instant 0ms optimistic send for plain text messages
    if (!editingMessage && !fileToSend) {
      setText("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
      onSendMessage({ text: trimmed, file: null });
      return;
    }

    setSending(true);
    try {
      await onSendMessage({ text: trimmed, file: fileToSend });
      setText("");
      setSelectedFile(null);
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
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
    <div className="mx-3 sm:mx-4 mb-[max(0.75rem,env(safe-area-inset-bottom))] mt-1 shrink-0">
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
        <div
          role="alert"
          className="mb-2 px-3.5 py-2 rounded-md bg-[var(--surface)] border border-[var(--seal)] text-xs text-[var(--ink)] flex items-center justify-between gap-2 animate-msg-in"
        >
          <span>
            <span className="hanko-seal px-1 py-0.5 text-[9px] mr-2">ERR</span>
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Ruled Stationery Writing Pad */}
      <div className="rounded-lg border border-[var(--border)] bg-[var(--elevated)] focus-within:border-[var(--slate-accent)] transition-colors overflow-hidden">
        {sending && selectedFile && (
          <div className="h-[2px] w-full bg-[var(--seal)] animate-pulse" />
        )}

        {(replyingTo || editingMessage) && (
          <div className="px-3.5 py-2 bg-[var(--surface)] border-b border-[var(--divider)] border-l-2 border-l-[var(--seal)] flex items-center justify-between gap-3 animate-msg-in">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase text-[var(--seal)] font-semibold">
                {editingMessage
                  ? "Editing Entry"
                  : `Replying to ${replyingTo.senderName}`}
              </p>
              <p className="text-xs text-[var(--ink-muted)] truncate">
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
              aria-label="Cancel context"
              className="p-1 rounded-sm text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedFile && !editingMessage && (
          <div className="px-3.5 py-2 bg-[var(--surface)] border-b border-[var(--divider)] flex items-center justify-between gap-3 animate-msg-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--slate-accent)] flex items-center justify-center shrink-0">
                {ALLOWED_IMAGE_TYPES.has(selectedFile.type) ? (
                  <Image className="w-3.5 h-3.5" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  title={selectedFile.name}
                  className="text-xs font-medium text-[var(--ink)] truncate"
                >
                  {selectedFile.name}
                </p>
                <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                  {formatBytes(selectedFile.size)} •{" "}
                  {sending ? "UPLOADING…" : "READY TO ATTACH"}
                </p>
              </div>
            </div>
            {!sending && (
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                aria-label="Remove file"
                className="p-1 rounded-sm text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="px-3.5 pt-2.5 pb-2 space-y-2">
          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder={
              recipientName ? `Write a note to ${recipientName}…` : "Write a note…"
            }
            className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] resize-none max-h-32 py-1 focus:outline-none"
          />

          <div className="pt-2 border-t border-[var(--divider)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={sending}
                onClick={() => fileInputRef.current?.click()}
                title="Attach file (max 5 MB)"
                aria-label="Attach file"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--slate-accent)] text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>+ File</span>
              </button>
              <button
                type="button"
                disabled={sending}
                onClick={() => imageInputRef.current?.click()}
                title="Upload image (max 5 MB)"
                aria-label="Upload image"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--slate-accent)] text-xs text-[var(--ink-muted)] hover:text-[var(--ink)] disabled:opacity-40 transition-colors cursor-pointer"
              >
                <Image className="w-3.5 h-3.5" />
                <span>+ Image</span>
              </button>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="hidden md:inline font-mono text-[10px] text-[var(--ink-muted)]">
                Enter to send
              </span>
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send message"
                className="px-3.5 py-1.5 rounded-md bg-[var(--seal)] hover:opacity-90 disabled:opacity-35 text-[var(--seal-ink)] font-mono text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-opacity cursor-pointer"
              >
                {sending ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <span>SEND ↵</span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
