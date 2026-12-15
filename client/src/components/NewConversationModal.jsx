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
      setError(err.message || "Could not start chat");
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
      className="fixed inset-0 z-50 bg-[var(--overlay)] backdrop-blur-sm flex items-start justify-center pt-12 sm:pt-20 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New chat"
        className="w-full max-w-lg quartz-panel quartz-chamfer rounded-xl overflow-hidden animate-msg-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 h-14 border-b border-[var(--bevel-bottom)] flex items-center justify-between">
          <span className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
            New Chat
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-[var(--bevel-bottom)]">
          <div className="grid grid-cols-2 p-1 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)]">
            <button
              type="button"
              onClick={() => {
                setTab("direct");
                setError("");
              }}
              className={`py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                tab === "direct"
                  ? "bg-[var(--action-bg)] text-[var(--action-ink)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Direct Chat
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("group");
                setError("");
              }}
              className={`py-2 rounded-md text-xs font-semibold transition cursor-pointer ${
                tab === "group"
                  ? "bg-[var(--action-bg)] text-[var(--action-ink)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              New Group
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-4 mt-4 p-3 rounded-lg bg-[var(--status-danger-soft)] border border-[var(--status-danger)]/50 text-xs text-[var(--text-primary)] flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase text-[var(--status-danger)]">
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
                  placeholder="Product Engineering"
                  className="w-full h-10 px-3.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] focus:border-[var(--text-secondary)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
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
                  className="w-full h-10 px-3.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] focus:border-[var(--text-secondary)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none transition"
                />
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member)}
                      className="pl-2 pr-2.5 py-1 rounded-full bg-[var(--elevated)] border border-[var(--bevel-top)] text-xs text-[var(--text-primary)] inline-flex items-center gap-1.5 cursor-pointer hover:border-[var(--status-danger)] transition"
                    >
                      <span className="w-4 h-4 rounded-full bg-[var(--panel-solid)] font-mono text-[9px] flex items-center justify-center">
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
              {tab === "group" ? "Add Members" : "Find People"}
            </label>
            <div className="flex items-center gap-2.5 h-10 px-3.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] focus-within:border-[var(--text-secondary)] transition">
              <Search className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
              <input
                autoFocus={tab === "direct"}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, @username, or email..."
                className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[var(--bevel-bottom)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] rounded-lg bg-[var(--elevated)]/65">
            {loadingUsers ? (
              <p className="p-6 text-center font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                Searching people...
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
                      checked ? "quartz-facet bg-[var(--hover-surface)]" : "hover:bg-[var(--hover-surface)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`relative w-9 h-9 rounded-full bg-[var(--panel-solid)] border flex items-center justify-center font-mono text-xs font-medium text-[var(--text-primary)] shrink-0 ${
                          isOnline ? "border-[var(--status-online)]" : "border-[var(--bevel-top)]"
                        }`}
                      >
                        {u.initials}
                        {isOnline && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[var(--status-online)] border-2 border-[var(--panel-solid)]" />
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
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--text-primary)]">
                        Chat <ArrowRight className="w-3 h-3" />
                      </span>
                    ) : (
                      <span
                        className={`w-5 h-5 rounded border flex items-center justify-center transition ${
                          checked
                            ? "bg-[var(--action-bg)] border-[var(--action-bg)] text-[var(--action-ink)]"
                            : "border-[var(--bevel-top)] bg-[var(--panel-solid)]"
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
              className="w-full h-10 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] disabled:opacity-45 text-[var(--action-ink)] text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{submitting ? "Creating Group..." : "Create Group"}</span>
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
