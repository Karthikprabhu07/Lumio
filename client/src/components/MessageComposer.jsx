import { useEffect, useRef, useState } from "react";
import { Paperclip, Image, X, FileText, Loader2, ArrowUpRight } from "lucide-react";
import { playSendTick } from "../utils/soundEngine";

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

const MAX_TEXTAREA_HEIGHT = 112;

function resizeTextarea(el, reset = false) {
  if (!el) return;
  if (reset || !el.value) {
    el.style.height = "40px";
    el.style.overflowY = "hidden";
    return;
  }
  el.style.height = "auto";
  const nextHeight = Math.min(Math.max(el.scrollHeight, 40), MAX_TEXTAREA_HEIGHT);
  el.style.height = `${nextHeight}px`;
  el.style.overflowY = el.scrollHeight > MAX_TEXTAREA_HEIGHT ? "auto" : "hidden";
}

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
        resizeTextarea(textareaRef.current);
      });
    }
  }, [editingMessage]);

  useEffect(() => {
    setSelectedFile(null);
    setError("");
    resizeTextarea(textareaRef.current, true);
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
    resizeTextarea(e.target);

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
      resizeTextarea(textareaRef.current, true);
      playSendTick();
      onSendMessage({ text: trimmed, file: null });
      return;
    }

    setSending(true);
    try {
      await onSendMessage({ text: trimmed, file: fileToSend });
      if (!editingMessage) {
        playSendTick();
      }
      setText("");
      setSelectedFile(null);
      resizeTextarea(textareaRef.current, true);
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
    <div className="shrink-0 px-3 sm:px-4 pt-2 pb-[max(0.85rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[var(--canvas)] via-[var(--canvas)] to-transparent">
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
          className="mb-2 px-3.5 py-2 rounded-xl bg-[var(--elevated)] border border-[var(--status-danger)]/60 text-xs text-[var(--text-primary)] flex items-center justify-between gap-2 animate-msg-in"
        >
          <span>
            <span className="font-mono text-[10px] uppercase text-[var(--status-danger)] mr-2">
              ERR
            </span>
            {error}
          </span>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Unified Monolithic Black Quartz Composer */}
      <div className="rounded-2xl quartz-panel focus-within:border-t-[var(--text-secondary)] transition-colors overflow-hidden">
        {sending && selectedFile && (
          <div className="h-[2px] w-full bg-[var(--action-bg)] animate-pulse" />
        )}

        {(replyingTo || editingMessage) && (
          <div className="px-3.5 py-2 bg-[var(--elevated)] border-b border-[var(--bevel-bottom)] border-l-2 border-l-[var(--action-bg)] flex items-center justify-between gap-3 animate-msg-in">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase text-[var(--text-primary)] font-semibold">
                {editingMessage
                  ? "Editing message"
                  : `Replying to ${replyingTo.senderName}`}
              </p>
              <p className="text-xs text-[var(--text-secondary)] truncate">
                {editingMessage
                  ? editingMessage.content
                  : replyingTo.content || replyingTo.attachment?.name || "Attachment"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onCancelContext();
                if (editingMessage) {
                  setText("");
                  resizeTextarea(textareaRef.current, true);
                }
              }}
              aria-label="Cancel context"
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedFile && !editingMessage && (
          <div className="px-3.5 py-2 bg-[var(--elevated)] border-b border-[var(--bevel-bottom)] flex items-center justify-between gap-3 animate-msg-in">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[var(--panel-solid)] border border-[var(--bevel-top)] text-[var(--text-primary)] flex items-center justify-center shrink-0">
                {ALLOWED_IMAGE_TYPES.has(selectedFile.type) ? (
                  <Image className="w-3.5 h-3.5" />
                ) : (
                  <FileText className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <p
                  title={selectedFile.name}
                  className="text-xs font-medium text-[var(--text-primary)] truncate"
                >
                  {selectedFile.name}
                </p>
                <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                  {formatBytes(selectedFile.size)} •{" "}
                  {sending ? "UPLOADING..." : "READY TO SEND"}
                </p>
              </div>
            </div>
            {!sending && (
              <button
                type="button"
                onClick={() => setSelectedFile(null)}
                aria-label="Remove file"
                className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-end gap-1.5 p-1.5">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={sending}
              onClick={() => fileInputRef.current?.click()}
              title="Attach file (max 5 MB)"
              aria-label="Attach file"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] disabled:opacity-40 transition cursor-pointer shrink-0"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => imageInputRef.current?.click()}
              title="Upload image (max 5 MB)"
              aria-label="Upload image"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] disabled:opacity-40 transition cursor-pointer shrink-0"
            >
              <Image className="w-4 h-4" />
            </button>
          </div>

          <textarea
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            placeholder="Message..."
            className="flex-1 min-w-0 min-h-[40px] max-h-[112px] overflow-hidden py-2 px-1.5 text-[16px] sm:text-[14px] leading-snug text-[var(--text-primary)] placeholder:text-[var(--text-muted)] bg-transparent resize-none focus:outline-none"
          />

          <button
            type="submit"
            disabled={!canSend}
            title="Send message"
            aria-label="Send message"
            className="w-10 h-10 shrink-0 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] disabled:opacity-30 text-[var(--action-ink)] inline-flex items-center justify-center transition cursor-pointer active:scale-95"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ArrowUpRight className="w-4.5 h-4.5" strokeWidth={2.25} />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
