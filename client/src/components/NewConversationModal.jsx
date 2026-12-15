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
      className="fixed inset-0 z-50 bg-[var(--overlay)] flex items-start justify-center pt-12 sm:pt-20 px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New thread entry"
        className="w-full max-w-lg rounded-lg border border-[var(--border)] bg-[var(--surface)] overflow-hidden animate-msg-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 h-12 border-b border-[var(--border)] bg-[var(--elevated)] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-[1px] bg-[var(--seal)]" />
            <span className="font-display text-lg font-medium text-[var(--ink)]">
              New Entry
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-md text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--hover-surface)] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 border-b border-[var(--border)] flex items-center gap-6 bg-[var(--surface)]">
          <button
            type="button"
            onClick={() => {
              setTab("direct");
              setError("");
            }}
            className={`py-2.5 font-mono text-[11px] uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
              tab === "direct"
                ? "border-[var(--seal)] text-[var(--ink)] font-semibold"
                : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            Direct Note
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("group");
              setError("");
            }}
            className={`py-2.5 font-mono text-[11px] uppercase tracking-wider border-b-2 transition-colors cursor-pointer ${
              tab === "group"
                ? "border-[var(--seal)] text-[var(--ink)] font-semibold"
                : "border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]"
            }`}
          >
            New Group
          </button>
        </div>

        {error && (
          <div className="mx-4 mt-4 p-3 rounded-md bg-[var(--seal-tint)] border border-[var(--seal)] text-xs text-[var(--ink)] flex items-center gap-2">
            <span className="hanko-seal px-1 py-0.5 text-[9px]">ERR</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCreateGroup} className="p-4 space-y-4">
          {tab === "group" && (
            <div className="space-y-3">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
                  Group Title
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Design System Notes"
                  className="w-full h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="Notebook topic or scope"
                  className="w-full h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none transition-colors"
                />
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member)}
                      className="pl-2 pr-2 py-1 rounded-sm border border-[var(--seal)] bg-[var(--seal-tint)] text-xs text-[var(--ink)] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span className="font-mono text-[10px] text-[var(--seal)] font-semibold">
                        {member.initials}
                      </span>
                      <span>{member.name}</span>
                      <X className="w-3 h-3 text-[var(--ink-muted)]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
              {tab === "group" ? "Add Members" : "Search Contacts"}
            </label>
            <div className="flex items-center gap-2.5 h-10 px-3 rounded-md bg-[var(--elevated)] border border-[var(--border)] focus-within:border-[var(--slate-accent)] transition-colors">
              <Search className="w-3.5 h-3.5 text-[var(--slate-accent)] shrink-0" />
              <input
                autoFocus={tab === "direct"}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, @username, or email…"
                className="w-full bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[var(--divider)] border border-[var(--border)] rounded-md bg-[var(--elevated)]">
            {loadingUsers ? (
              <p className="p-6 text-center font-mono text-[11px] uppercase text-[var(--ink-muted)]">
                Searching directory…
              </p>
            ) : users.length === 0 ? (
              <p className="p-6 text-center font-mono text-[11px] uppercase text-[var(--ink-muted)]">
                No matching contacts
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
                    className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                      checked ? "bg-[var(--seal-tint)]" : "hover:bg-[var(--hover-surface)]"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-9 h-9 rounded-md bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--ink)] shrink-0">
                        {u.initials}
                        {isOnline && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-[1px] bg-[var(--matcha)] ring-1 ring-[var(--surface)]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--ink)] truncate">
                          {u.name}
                        </p>
                        <p className="font-mono text-[10px] uppercase text-[var(--ink-muted)] truncate">
                          {u.handle}
                        </p>
                      </div>
                    </div>

                    {tab === "direct" ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--seal)]">
                        Write <ArrowRight className="w-3 h-3" />
                      </span>
                    ) : (
                      <span
                        className={`w-5 h-5 rounded-sm border flex items-center justify-center transition-colors ${
                          checked
                            ? "bg-[var(--seal)] border-[var(--seal)] text-[var(--seal-ink)]"
                            : "border-[var(--border)] bg-[var(--surface)]"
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
              className="w-full h-10 rounded-md bg-[var(--seal)] hover:opacity-90 disabled:opacity-45 text-[var(--seal-ink)] font-mono text-xs font-semibold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              {submitting ? "Creating Group…" : "Create Group"}
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
