import { useEffect, useState } from "react";
import { searchUsersRequest } from "../services/chatService";
import { useSocket } from "../context/SocketContext";

export default function NewConversationModal({
  isOpen,
  initialTab = "direct",
  onClose,
  onStartPrivateChat,
  onCreateGroup,
}) {
  const { onlineUserIds, hasPresenceSnapshot } = useSocket();
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [groupDescription, setGroupDescription] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    setError("");
    setQuery("");
    setGroupName("");
    setGroupDescription("");
    setSelectedMembers([]);
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoadingUsers(true);
      try {
        const data = await searchUsersRequest(query.trim(), 25);
        if (active) setUsers(data.users || []);
      } catch (err) {
        if (active) setError(err.message || "Failed to search users");
      } finally {
        if (active) setLoadingUsers(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  if (!isOpen) return null;

  const isSelected = (userId) => selectedMembers.some((m) => m.id === userId);

  const toggleMember = (user) => {
    setSelectedMembers((prev) =>
      prev.some((m) => m.id === user.id)
        ? prev.filter((m) => m.id !== user.id)
        : [...prev, user]
    );
  };

  const handleSelectDirectUser = async (user) => {
    setError("");
    setSubmitting(true);
    try {
      await onStartPrivateChat(user.id);
      onClose();
    } catch (err) {
      setError(err.message || "Could not start conversation");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setError("Group name is required");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      await onCreateGroup({
        name: groupName.trim(),
        description: groupDescription.trim(),
        memberIds: selectedMembers.map((m) => m.id),
      });
      onClose();
    } catch (err) {
      setError(err.message || "Could not create group");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[var(--overlay)] flex items-start justify-center pt-0 sm:pt-12 sm:px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New thread"
        className="w-full max-w-lg bg-[var(--sheet)] border-b sm:border border-[var(--rule-strong)] sm:rounded-[2px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 h-12 border-b border-[var(--rule)] flex items-center justify-between">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
            NEW THREAD
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="font-mono text-[10px] uppercase tracking-[0.08em] px-1.5 py-0.5 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] cursor-pointer transition-colors"
          >
            ESC
          </button>
        </div>

        {/* Underlined Tabs */}
        <div className="px-4 sm:px-5 py-2 border-b border-[var(--rule)] bg-[var(--paper)] flex items-center gap-6">
          <button
            type="button"
            onClick={() => {
              setTab("direct");
              setError("");
            }}
            className={`py-1 font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors cursor-pointer ${
              tab === "direct"
                ? "border-[var(--ink)] text-[var(--ink)] font-semibold"
                : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
            }`}
          >
            DIRECT THREAD
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("group");
              setError("");
            }}
            className={`py-1 font-mono text-[11px] uppercase tracking-[0.08em] border-b-2 transition-colors cursor-pointer ${
              tab === "group"
                ? "border-[var(--ink)] text-[var(--ink)] font-semibold"
                : "border-transparent text-[var(--ink-2)] hover:text-[var(--ink)]"
            }`}
          >
            NEW GROUP
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mx-4 sm:mx-5 mt-4 p-2.5 border border-[var(--signal)] rounded-[2px] bg-[var(--paper)] font-mono text-[11px] text-[var(--ink)]"
          >
            <span className="text-[var(--signal)] font-semibold mr-2">ERR</span>
            {error}
          </div>
        )}

        <form onSubmit={handleCreateGroup} className="p-4 sm:p-5 space-y-4">
          {tab === "group" && (
            <div className="space-y-3">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                  GROUP TITLE
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Editorial Desk"
                  className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
                  DESCRIPTION (OPTIONAL)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="Purpose or working topic"
                  className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
                />
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member)}
                      className="px-2 py-1 rounded-[2px] border border-[var(--rule-strong)] bg-[var(--paper)] font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--ink)] hover:border-[var(--signal)] cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <span>{member.name}</span>
                      <span className="text-[var(--signal)]">×</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-1">
              {tab === "group" ? "ADD MEMBERS" : "DIRECTORY LOOKUP"}
            </label>
            <input
              autoFocus={tab === "direct"}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name, @username, or email…"
              className="w-full h-10 px-3 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] focus:border-[var(--signal)] font-serif-ledger text-base text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
            />
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[var(--rule)] border border-[var(--rule)] rounded-[2px] bg-[var(--paper)]">
            {loadingUsers ? (
              <p className="p-4 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                SEARCHING DIRECTORY…
              </p>
            ) : users.length === 0 ? (
              <p className="p-4 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                NO MATCHING USERS FOUND
              </p>
            ) : (
              users.map((u) => {
                const checked = isSelected(u.id);
                const isOnline = hasPresenceSnapshot
                  ? onlineUserIds.has(u.id)
                  : u.presence === "online";
                return (
                  <button
                    key={u.id}
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      tab === "direct" ? handleSelectDirectUser(u) : toggleMember(u)
                    }
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors ${
                      checked
                        ? "bg-[var(--ink)] text-[var(--paper)]"
                        : "hover:bg-[var(--sheet)] text-[var(--ink)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <svg viewBox="0 0 10 10" className="w-2 h-2 shrink-0" aria-hidden="true">
                        <circle
                          cx="5"
                          cy="5"
                          r="3.75"
                          fill={isOnline ? "var(--signal)" : "none"}
                          stroke={isOnline ? "var(--signal)" : "var(--ink-2)"}
                          strokeWidth="1.25"
                        />
                      </svg>
                      <div className="min-w-0">
                        <p title={u.name} className="font-serif-ledger text-[16px] truncate">
                          {u.name}
                        </p>
                        <p
                          className={`font-mono text-[10px] uppercase truncate ${
                            checked ? "text-[var(--paper)] opacity-75" : "text-[var(--ink-2)]"
                          }`}
                        >
                          {u.handle}
                        </p>
                      </div>
                    </div>

                    {tab === "direct" ? (
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--signal)] shrink-0">
                        OPEN →
                      </span>
                    ) : (
                      <span
                        className={`font-mono text-[10px] uppercase tracking-[0.08em] px-1.5 py-0.5 border rounded-[2px] shrink-0 ${
                          checked
                            ? "border-[var(--signal)] bg-[var(--signal)] text-[var(--signal-ink)]"
                            : "border-[var(--rule-strong)] text-[var(--ink)]"
                        }`}
                      >
                        {checked ? "ADDED" : "SELECT"}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {tab === "group" && (
            <button
              type="submit"
              disabled={submitting || !groupName.trim()}
              className="w-full h-10 rounded-[2px] bg-[var(--signal)] disabled:opacity-40 text-[var(--signal-ink)] font-mono text-[11px] font-medium uppercase tracking-[0.08em] cursor-pointer"
            >
              {submitting ? "CREATING GROUP…" : "CREATE GROUP"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
