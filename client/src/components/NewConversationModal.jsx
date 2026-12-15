import { useEffect, useState } from "react";
import { X, Search, ArrowRight, Check, Users } from "lucide-react";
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
      className="fixed inset-0 z-50 bg-[var(--backdrop-overlay)] backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg spatial-panel backdrop-blur-2xl bg-[var(--bg-panel-translucent)] border border-[var(--border-strong)] rounded-2xl overflow-hidden shadow-2xl animate-msg-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 h-14 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-[var(--accent-teal)]" />
            <span className="font-display text-sm font-bold text-[var(--text-primary)]">
              New Conversation
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-[var(--border-subtle)]">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => {
                setTab("direct");
                setError("");
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === "direct"
                  ? "bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Direct Message
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("group");
                setError("");
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === "group"
                  ? "bg-[var(--bg-panel)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              New Group
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-4 mt-4 p-3 rounded-xl bg-[var(--status-unread-soft)] border border-[var(--status-unread)]/50 text-xs text-[var(--text-primary)] flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase text-[var(--status-unread)]">
              ERR
            </span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCreateGroup} className="p-4 space-y-4">
          {tab === "group" && (
            <div className="space-y-3">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                  Group Name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Design Systems"
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="Topic, scope, or team purpose"
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus:border-[var(--accent-teal)] focus:ring-2 focus:ring-[var(--accent-teal-ring)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                />
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member)}
                      className="pl-2 pr-2.5 py-1 rounded-full bg-[var(--accent-teal-soft)] border border-[var(--accent-teal)]/35 text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer hover:border-[var(--status-unread)] transition"
                    >
                      <span className="w-4 h-4 rounded-full bg-[var(--bg-panel)] font-mono text-[9px] flex items-center justify-center">
                        {member.initials}
                      </span>
                      <span>{member.name}</span>
                      <X className="w-3 h-3 text-[var(--text-secondary)]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              {tab === "group" ? "Add Members" : "Search People"}
            </label>
            <div className="flex items-center gap-2.5 h-10 px-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] focus-within:border-[var(--accent-teal)] focus-within:ring-2 focus-within:ring-[var(--accent-teal-ring)] transition">
              <Search className="w-3.5 h-3.5 text-[var(--accent-teal)] shrink-0" />
              <input
                autoFocus={tab === "direct"}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, @username, or email..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-elevated)]/60">
            {loadingUsers ? (
              <p className="p-6 text-center font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                Searching directory...
              </p>
            ) : users.length === 0 ? (
              <p className="p-6 text-center font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                No matching users found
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
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                      checked ? "bg-[var(--accent-teal-soft)]" : "hover:bg-[var(--bg-hover)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-9 h-9 rounded-xl bg-[var(--bg-panel)] border border-[var(--border-subtle)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0">
                        {u.initials}
                        {isOnline && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-panel)]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {u.name}
                        </p>
                        <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)] truncate">
                          {u.handle}
                        </p>
                      </div>
                    </div>

                    {tab === "direct" ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--accent-teal)]">
                        Message <ArrowRight className="w-3 h-3" />
                      </span>
                    ) : (
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                          checked
                            ? "bg-[var(--accent-teal)] border-[var(--accent-teal)] text-[var(--accent-on-teal)]"
                            : "border-[var(--border-strong)] bg-[var(--bg-panel)]"
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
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
              className="w-full h-10 rounded-xl bg-[var(--accent-teal)] hover:bg-[var(--accent-teal-hover)] disabled:opacity-45 text-[var(--accent-on-teal)] text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer shadow-xs"
            >
              <Users className="w-3.5 h-3.5" />
              {submitting ? "Creating Group..." : "Create Group"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
