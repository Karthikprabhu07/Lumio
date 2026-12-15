import { useEffect, useState } from "react";
import {
  X,
  VolumeX,
  Volume2,
  Search,
  Image,
  FileText,
  Plus,
  MoreHorizontal,
  LogOut,
  Users,
  Shield,
  UserMinus,
  Download,
} from "lucide-react";
import { searchUsersRequest } from "../services/chatService";

function getFileExtension(filename = "") {
  const parts = String(filename).split(".");
  if (parts.length < 2) return "FILE";
  return parts.pop().slice(0, 4).toUpperCase();
}

export default function InfoPanel({
  conversation,
  currentUserId,
  isOpen,
  inviteOpenSignal = 0,
  onClose,
  onAddMembers,
  onRemoveMember,
  onToggleAdmin,
  onLeaveGroup,
  onToggleMute,
  onOpenSearch,
}) {
  const [addingMember, setAddingMember] = useState(false);
  const [memberQuery, setMemberQuery] = useState("");
  const [candidateUsers, setCandidateUsers] = useState([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [openMenuMemberId, setOpenMenuMemberId] = useState(null);
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setAddingMember(false);
    setMemberQuery("");
    setOpenMenuMemberId(null);
    setActionError("");
  }, [conversation?.id]);

  useEffect(() => {
    if (
      inviteOpenSignal > 0 &&
      conversation?.type === "group" &&
      conversation?.isCurrentUserAdmin
    ) {
      setAddingMember(true);
    }
  }, [inviteOpenSignal, conversation?.type, conversation?.isCurrentUserAdmin]);

  useEffect(() => {
    if (!addingMember || !conversation) return;
    let active = true;

    const timer = setTimeout(async () => {
      setLoadingCandidates(true);
      try {
        const data = await searchUsersRequest(memberQuery.trim(), 20);
        if (!active) return;
        const existingIds = new Set((conversation.members || []).map((m) => m.id));
        setCandidateUsers((data.users || []).filter((u) => !existingIds.has(u.id)));
      } catch (err) {
        if (active) setActionError(err.message || "Failed to load users");
      } finally {
        if (active) setLoadingCandidates(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [addingMember, memberQuery, conversation]);

  if (!isOpen || !conversation) return null;

  const isGroup = conversation.type === "group";
  const isAdmin = Boolean(conversation.isCurrentUserAdmin);
  const sharedMedia = conversation.sharedMedia || [];
  const sharedFiles = conversation.sharedFiles || [];
  const mutualGroups = conversation.mutualGroups || [];

  const handleAddMember = async (userId) => {
    setActionError("");
    setBusy(true);
    try {
      await onAddMembers?.(conversation.id, [userId]);
      setAddingMember(false);
      setMemberQuery("");
    } catch (err) {
      setActionError(err.message || "Could not add member");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleAdmin = async (member) => {
    setActionError("");
    setBusy(true);
    try {
      await onToggleAdmin?.(conversation.id, member.id, !member.isAdmin);
      setOpenMenuMemberId(null);
    } catch (err) {
      setActionError(err.message || "Could not update admin role");
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    setActionError("");
    setBusy(true);
    try {
      await onRemoveMember?.(conversation.id, memberId);
      setOpenMenuMemberId(null);
    } catch (err) {
      setActionError(err.message || "Could not remove member");
    } finally {
      setBusy(false);
    }
  };

  const handleLeaveGroup = async () => {
    setActionError("");
    setBusy(true);
    try {
      await onLeaveGroup?.(conversation.id);
    } catch (err) {
      setActionError(err.message || "Could not leave group");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div
        onClick={onClose}
        className="xl:hidden fixed inset-0 bg-[var(--overlay)] z-30"
      />

      <aside className="fixed xl:static right-0 top-0 bottom-0 z-40 w-[280px] bg-[var(--surface)] border-l border-[var(--border)] flex flex-col h-full overflow-y-auto shrink-0 divide-y divide-[var(--divider)]">
        {/* Top Masthead */}
        <div className="px-4 h-14 flex items-center justify-between shrink-0">
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            {isGroup ? "DOSSIER // GROUP" : "DOSSIER // CONTACT"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-md border border-[var(--border)] bg-[var(--elevated)] text-[var(--ink-muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Section 1: Contact / Group Profile */}
        <div className="p-4 space-y-4 shrink-0">
          <div className="flex flex-col items-center text-center">
            <div className="relative w-14 h-14 rounded-lg bg-[var(--elevated)] border border-[var(--border)] flex items-center justify-center font-display text-xl font-medium text-[var(--ink)]">
              {conversation.initials}
              {!isGroup && conversation.online && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-[2px] bg-[var(--matcha)] ring-2 ring-[var(--surface)]" />
              )}
            </div>

            <h3
              title={conversation.name}
              className="mt-3 font-display text-xl font-medium text-[var(--ink)] max-w-full truncate"
            >
              {conversation.name}
            </h3>

            <p className="font-mono text-[10px] uppercase tracking-wider mt-1">
              {isGroup ? (
                <span className="text-[var(--ink-muted)]">
                  GROUP • {conversation.members?.length || 0} MEMBERS
                </span>
              ) : conversation.online ? (
                <span className="text-[var(--matcha)] font-medium">
                  DIRECT • ONLINE
                </span>
              ) : (
                <span className="text-[var(--ink-muted)]">DIRECT • OFFLINE</span>
              )}
            </p>

            {conversation.handle && (
              <p className="font-mono text-[10px] text-[var(--ink-muted)] mt-1 truncate max-w-full">
                {conversation.handle}
              </p>
            )}

            {(isGroup ? conversation.description : conversation.bio) && (
              <p className="text-xs text-[var(--ink-muted)] mt-2.5 leading-relaxed">
                {isGroup ? conversation.description : conversation.bio}
              </p>
            )}
          </div>

          {actionError && (
            <p className="text-left font-mono text-[10px] text-[var(--seal)] bg-[var(--seal-tint)] border border-[var(--seal)] rounded-md px-2.5 py-2">
              {actionError}
            </p>
          )}

          {isGroup ? (
            isAdmin && (
              <button
                type="button"
                onClick={() => setAddingMember((prev) => !prev)}
                className="w-full py-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--seal)] hover:text-[var(--seal)] text-xs font-medium text-[var(--ink)] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {addingMember ? "Close Picker" : "Add Member"}
              </button>
            )
          ) : (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onToggleMute?.(conversation.id)}
                className={`py-2 rounded-md border flex flex-col items-center gap-1 text-[10px] font-mono uppercase cursor-pointer transition-colors ${
                  conversation.muted
                    ? "border-[var(--seal)] bg-[var(--seal-tint)] text-[var(--seal)]"
                    : "border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                }`}
              >
                {conversation.muted ? (
                  <Volume2 className="w-3.5 h-3.5" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{conversation.muted ? "Muted" : "Mute"}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSearch}
                className="py-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] flex flex-col items-center gap-1 text-[10px] font-mono uppercase text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Search</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("lumio-shared-media");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="py-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--slate-accent)] flex flex-col items-center gap-1 text-[10px] font-mono uppercase text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer transition-colors"
              >
                <Image className="w-3.5 h-3.5" />
                <span>Media</span>
              </button>
            </div>
          )}

          {isGroup && addingMember && (
            <div className="space-y-2 p-2.5 rounded-md bg-[var(--elevated)] border border-[var(--border)]">
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search user to add…"
                className="w-full h-8 px-2.5 rounded-sm bg-[var(--surface)] border border-[var(--border)] focus:border-[var(--slate-accent)] text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
              />
              <div className="max-h-36 overflow-y-auto divide-y divide-[var(--divider)]">
                {loadingCandidates ? (
                  <p className="py-3 text-center font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                    Searching…
                  </p>
                ) : candidateUsers.length === 0 ? (
                  <p className="py-3 text-center font-mono text-[10px] uppercase text-[var(--ink-muted)]">
                    No users available
                  </p>
                ) : (
                  candidateUsers.map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleAddMember(candidate.id)}
                      className="w-full py-2 px-1.5 flex items-center justify-between gap-2 hover:bg-[var(--hover-surface)] text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--ink)] truncate">
                          {candidate.name}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--ink-muted)] truncate">
                          {candidate.handle}
                        </p>
                      </div>
                      <Plus className="w-3.5 h-3.5 text-[var(--seal)] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Group Member Directory */}
        {isGroup && conversation.members && (
          <div className="p-4 space-y-2.5 shrink-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              MEMBERS ({String(conversation.members.length).padStart(2, "0")})
            </p>
            <div className="divide-y divide-[var(--divider)] border-t border-[var(--divider)]">
              {conversation.members.map((member) => {
                const isMe = member.id === currentUserId;
                const menuOpen = openMenuMemberId === member.id;
                return (
                  <div key={member.id} className="py-2 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-7 h-7 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex items-center justify-center font-mono text-[10px] font-semibold text-[var(--ink)] shrink-0">
                          {member.initials}
                          {member.online && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-[1px] bg-[var(--matcha)] ring-1 ring-[var(--surface)]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[var(--ink)] truncate">
                            {member.name}
                            {isMe ? " (You)" : ""}
                          </p>
                          <p className="font-mono text-[9px] text-[var(--ink-muted)] truncate">
                            {member.handle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {member.isAdmin && (
                          <span className="hanko-seal bg-[var(--seal-tint)] px-1.5 py-0.5 rounded-sm text-[9px]">
                            ADMIN
                          </span>
                        )}
                        {isAdmin && !isMe && (
                          <button
                            type="button"
                            onClick={() =>
                              setOpenMenuMemberId((prev) =>
                                prev === member.id ? null : member.id
                              )
                            }
                            aria-label={`Manage ${member.name}`}
                            className="p-1 rounded-sm text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--hover-surface)] cursor-pointer"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isAdmin && !isMe && menuOpen && (
                      <div className="ml-9 p-1.5 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex flex-col gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleAdmin(member)}
                          className="w-full px-2 py-1 rounded-sm text-left text-[11px] text-[var(--ink)] hover:bg-[var(--hover-surface)] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Shield className="w-3 h-3 text-[var(--slate-accent)]" />
                          {member.isAdmin ? "Dismiss Admin" : "Make Admin"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveMember(member.id)}
                          className="w-full px-2 py-1 rounded-sm text-left text-[11px] text-[var(--seal)] hover:bg-[var(--seal-tint)] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserMinus className="w-3 h-3" />
                          Remove Member
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Section 3: Real Shared Media & Files */}
        <div id="lumio-shared-media" className="p-4 space-y-3 shrink-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
            SHARED MEDIA &amp; FILES
          </p>

          {sharedMedia.length === 0 && sharedFiles.length === 0 ? (
            <p className="text-xs text-[var(--ink-muted)] font-mono">
              No attachments recorded yet.
            </p>
          ) : (
            <>
              {sharedMedia.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {sharedMedia.slice(0, 6).map((media) =>
                    media.url ? (
                      <a
                        key={media.id}
                        href={media.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={media.label}
                        className="aspect-square rounded-md border border-[var(--border)] hover:border-[var(--seal)] overflow-hidden bg-[var(--elevated)] block transition-colors"
                      >
                        <img
                          src={media.url}
                          alt={media.label}
                          className="w-full h-full object-cover"
                          loading="lazy"
                        />
                      </a>
                    ) : (
                      <div
                        key={media.id}
                        className="aspect-square rounded-md border border-[var(--border)] bg-[var(--elevated)] flex items-end p-2"
                      >
                        <span
                          title={media.label}
                          className="font-mono text-[9px] text-[var(--ink-muted)] truncate"
                        >
                          {media.label}
                        </span>
                      </div>
                    )
                  )}
                </div>
              )}

              {sharedFiles.length > 0 && (
                <div className="space-y-2">
                  {sharedFiles.map((file) => {
                    const ext = getFileExtension(file.name);
                    const rowContent = (
                      <>
                        <div className="w-8 h-8 rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--slate-accent)] font-mono text-[9px] font-bold flex items-center justify-center shrink-0">
                          {ext || <FileText className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            title={file.name}
                            className="text-xs font-medium text-[var(--ink)] break-words"
                          >
                            {file.name}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--ink-muted)]">
                            {file.size}
                            {file.date ? ` • ${file.date}` : ""}
                          </p>
                        </div>
                        {file.url && (
                          <Download className="w-3.5 h-3.5 text-[var(--seal)] shrink-0" />
                        )}
                      </>
                    );

                    return file.url ? (
                      <a
                        key={file.id}
                        href={file.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        download={file.name}
                        className="p-2.5 rounded-md bg-[var(--elevated)] border border-[var(--border)] hover:border-[var(--seal)] flex items-center gap-2.5 transition-colors"
                      >
                        {rowContent}
                      </a>
                    ) : (
                      <div
                        key={file.id}
                        className="p-2.5 rounded-md bg-[var(--elevated)] border border-[var(--border)] flex items-center gap-2.5"
                      >
                        {rowContent}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Section 4: Mutual Channels (rendered ONLY if computable from state) or Group Leave */}
        {!isGroup && mutualGroups.length > 0 && (
          <div className="p-4 space-y-2.5 shrink-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--ink-muted)]">
              MUTUAL CHANNELS
            </p>
            <div className="space-y-1.5">
              {mutualGroups.map((group) => (
                <div
                  key={group}
                  className="flex items-center gap-2 text-xs text-[var(--ink)] px-2.5 py-2 rounded-md bg-[var(--elevated)] border border-[var(--border)]"
                >
                  <Users className="w-3.5 h-3.5 text-[var(--slate-accent)] shrink-0" />
                  <span title={group} className="truncate">
                    {group}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {isGroup && (
          <div className="p-4 mt-auto shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={handleLeaveGroup}
              className="w-full py-2 rounded-md border border-[var(--border)] bg-[var(--elevated)] hover:border-[var(--seal)] text-xs font-medium text-[var(--seal)] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Group
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
