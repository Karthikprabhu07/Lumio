import { useEffect, useRef, useState } from "react";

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
          textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 144)}px`;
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
    e.target.style.height = `${Math.min(e.target.scrollHeight, 144)}px`;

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
    <div className="border-t-2 border-[var(--rule-strong)] bg-[var(--sheet)] shrink-0 pb-[env(safe-area-inset-bottom)]">
      {sending && selectedFile && (
        <div className="h-[2px] w-full bg-[var(--signal)] animate-pulse" />
      )}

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
          className="px-4 sm:px-6 py-2 bg-[var(--paper)] border-b border-[var(--signal)] flex items-center justify-between gap-3"
        >
          <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink)] truncate">
            <span className="text-[var(--signal)] font-semibold mr-2">ERR</span>
            {error}
          </p>
          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Dismiss error"
            className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer shrink-0"
          >
            [DISMISS]
          </button>
        </div>
      )}

      {(replyingTo || editingMessage) && (
        <div className="px-4 sm:px-6 py-2 bg-[var(--paper)] border-b border-[var(--rule)] border-l-2 border-l-[var(--signal)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--signal)] font-semibold">
              {editingMessage
                ? "EDITING ENTRY"
                : `↳ REPLY TO ${replyingTo.senderName}`}
            </p>
            <p className="font-serif-ledger italic text-[15px] text-[var(--ink-2)] truncate">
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
            aria-label="Cancel reply or edit"
            className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer shrink-0"
          >
            [CANCEL]
          </button>
        </div>
      )}

      {selectedFile && !editingMessage && (
        <div className="px-4 sm:px-6 py-2 bg-[var(--paper)] border-b border-[var(--rule)] flex items-center justify-between gap-3">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--signal)] shrink-0">
              [{ALLOWED_IMAGE_TYPES.has(selectedFile.type) ? "IMG" : "FILE"}]
            </span>
            <span
              title={selectedFile.name}
              className="font-serif-ledger text-[15px] text-[var(--ink)] truncate"
            >
              {selectedFile.name}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink-2)] shrink-0 tabular-nums">
              {formatBytes(selectedFile.size)}
              {sending ? " · UPLOADING…" : ""}
            </span>
          </div>
          {!sending && (
            <button
              type="button"
              onClick={() => setSelectedFile(null)}
              aria-label="Remove selected file"
              className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--signal)] cursor-pointer shrink-0"
            >
              [REMOVE]
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="px-4 sm:px-6 py-3 space-y-2.5">
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={`Write to ${recipientName}…`}
          className="w-full bg-transparent font-serif-ledger text-[18px] leading-[1.45] text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] resize-none max-h-36 focus:outline-none"
        />

        <div className="pt-2 border-t border-[var(--rule)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={sending}
              onClick={() => fileInputRef.current?.click()}
              title="Attach document or file (max 5 MB)"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              ATTACH
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={() => imageInputRef.current?.click()}
              title="Upload image (max 5 MB)"
              className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              IMAGE
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              ENTER ↵ SEND
            </span>
            <button
              type="submit"
              disabled={!canSend}
              className="px-4 py-1.5 rounded-[2px] bg-[var(--signal)] disabled:opacity-35 text-[var(--signal-ink)] font-mono text-[11px] font-medium uppercase tracking-[0.08em] cursor-pointer transition-opacity"
            >
              {sending ? "SENDING…" : editingMessage ? "UPDATE" : "SEND"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
