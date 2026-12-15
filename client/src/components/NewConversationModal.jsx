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
      className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-12 sm:pt-20 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#161614] border border-[#282825] rounded-xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 h-14 border-b border-[#282825] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#FF5722]" />
            <span className="font-mono text-xs uppercase tracking-wider text-[#F4F1EA]">
              New Conversation
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 border-b border-[#282825]">
          <div className="grid grid-cols-2 p-1 rounded-xl bg-[#0F0F0E] border border-[#282825]">
            <button
              type="button"
              onClick={() => {
                setTab("direct");
                setError("");
              }}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === "direct"
                  ? "bg-[#F4F1EA] text-[#111110]"
                  : "text-[#8E8D86] hover:text-[#F4F1EA]"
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
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                tab === "group"
                  ? "bg-[#F4F1EA] text-[#111110]"
                  : "text-[#8E8D86] hover:text-[#F4F1EA]"
              }`}
            >
              Create Group
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-4 mt-4 p-3 rounded-xl bg-[#0F0F0E] border border-[#FF5722]/70 text-xs text-[#F4F1EA] flex items-center gap-2">
            <span className="font-mono text-[10px] uppercase text-[#FF5722]">ERR</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleCreateGroup} className="p-4 space-y-4">
          {tab === "group" && (
            <div className="space-y-3">
              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-1.5">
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
                  className="w-full h-10 px-3 rounded-xl bg-[#0F0F0E] border border-[#282825] focus:border-[#F4F1EA] text-sm text-[#F4F1EA] focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-1.5">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="Topic, scope, or team purpose"
                  className="w-full h-10 px-3 rounded-xl bg-[#0F0F0E] border border-[#282825] focus:border-[#F4F1EA] text-sm text-[#F4F1EA] focus:outline-none"
                />
              </div>

              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {selectedMembers.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => toggleMember(member)}
                      className="px-2.5 py-1 rounded-lg bg-[#1E1E1B] border border-[#282825] text-xs text-[#F4F1EA] inline-flex items-center gap-1.5 cursor-pointer hover:border-[#FF5722]"
                    >
                      <span>{member.name}</span>
                      <X className="w-3 h-3 text-[#8E8D86]" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[#8E8D86] mb-1.5">
              {tab === "group" ? "Add Members" : "Search People"}
            </label>
            <div className="flex items-center gap-2.5 h-10 px-3 rounded-xl bg-[#0F0F0E] border border-[#282825] focus-within:border-[#F4F1EA]">
              <Search className="w-3.5 h-3.5 text-[#8E8D86] shrink-0" />
              <input
                autoFocus={tab === "direct"}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, @username, or email..."
                className="w-full bg-transparent text-sm text-[#F4F1EA] placeholder:text-[#8E8D86] focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-[#282825]/70 border border-[#282825] rounded-xl bg-[#0F0F0E]">
            {loadingUsers ? (
              <p className="p-6 text-center font-mono text-[11px] uppercase text-[#8E8D86]">
                Searching directory...
              </p>
            ) : users.length === 0 ? (
              <p className="p-6 text-center font-mono text-[11px] uppercase text-[#8E8D86]">
                No matching users found
              </p>
            ) : (
              users.map((u) => {
                const checked = isSelected(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      tab === "direct" ? handleSelectDirectUser(u) : toggleMember(u)
                    }
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#1E1E1B] text-left transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative w-9 h-9 rounded-[10px] bg-[#161614] border border-[#282825] flex items-center justify-center font-mono text-xs font-semibold text-[#F4F1EA] shrink-0">
                        {u.initials}
                        {(hasPresenceSnapshot ? onlineUserIds.has(u.id) : u.presence === "online") && (
                          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-2 ring-[#0F0F0E]" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F4F1EA] truncate">{u.name}</p>
                        <p className="font-mono text-[10px] uppercase text-[#8E8D86] truncate">
                          {u.handle}
                        </p>
                      </div>
                    </div>

                    {tab === "direct" ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[#8E8D86]">
                        Message <ArrowRight className="w-3 h-3" />
                      </span>
                    ) : (
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                          checked
                            ? "bg-[#FF5722] border-[#FF5722] text-[#F4F1EA]"
                            : "border-[#282825] bg-[#161614]"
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
              className="w-full h-10 rounded-xl bg-[#F4F1EA] hover:bg-white disabled:opacity-50 text-[#111110] text-xs font-semibold inline-flex items-center justify-center gap-2 transition cursor-pointer"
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
