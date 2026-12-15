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
        className="xl:hidden fixed inset-0 bg-[var(--overlay)] backdrop-blur-sm z-30"
      />

      <aside className="fixed inset-x-0 bottom-0 top-auto max-h-[85dvh] rounded-t-2xl md:inset-y-0 md:left-auto md:right-0 md:max-h-none md:rounded-none md:w-[280px] xl:static xl:w-[280px] z-40 p-3 pt-2 md:pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] xl:p-0 bg-[var(--canvas)]/95 xl:bg-transparent backdrop-blur-xl xl:backdrop-blur-none border-t md:border-t-0 md:border-l xl:border-l-0 border-[var(--bevel-top)] md:border-[var(--bevel-bottom)] flex flex-col gap-3 h-auto md:h-full overflow-y-auto shrink-0 animate-msg-in md:animate-none">
        <div className="md:hidden flex justify-center pt-1 pb-0.5 shrink-0">
          <span className="w-9 h-1 rounded-full bg-[var(--bevel-top)]" />
        </div>
        {/* Card 1: Profile / Group Members */}
        <div className="quartz-panel rounded-xl p-4 shrink-0">
          <div className="flex items-center justify-between pb-3 mb-3.5 border-b border-[var(--bevel-bottom)]">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
              {isGroup ? "GROUP INFO" : "CHAT INFO"}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close info panel"
              className="min-w-[44px] min-h-[44px] md:min-w-0 md:min-h-0 -mr-2 md:mr-0 p-1.5 flex items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] transition cursor-pointer"
            >
              <X className="w-4 h-4 md:w-3.5 md:h-3.5" />
            </button>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="relative">
              {conversation.avatarUrl ? (
                <img
                  src={conversation.avatarUrl}
                  alt={conversation.name}
                  className={`w-14 h-14 rounded-full object-cover border ${
                    !isGroup && conversation.online
                      ? "border-[var(--status-online)]"
                      : "border-[var(--bevel-top)]"
                  }`}
                />
              ) : (
                <div
                  className={`w-14 h-14 rounded-full bg-[var(--elevated)] border flex items-center justify-center font-mono text-lg font-semibold text-[var(--text-primary)] ${
                    !isGroup && conversation.online
                      ? "border-[var(--status-online)]"
                      : "border-[var(--bevel-top)]"
                  }`}
                >
                  {conversation.initials}
                </div>
              )}
              {!isGroup && conversation.online && (
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[var(--status-online)] border-2 border-[var(--panel-solid)]" />
              )}
            </div>

            <h3
              title={conversation.name}
              className="mt-3 text-lg font-semibold tracking-tight text-[var(--text-primary)] max-w-full truncate"
            >
              {conversation.name}
            </h3>

            <span className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] font-mono text-[9px] uppercase tracking-wider text-[var(--text-secondary)]">
              {!isGroup && conversation.online && (
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--status-online)]" />
              )}
              {isGroup
                ? `GROUP • ${conversation.members?.length || 0} MEMBERS`
                : conversation.online
                  ? "ONLINE"
                  : "OFFLINE"}
            </span>

            {conversation.handle && (
              <p className="font-mono text-[10px] text-[var(--text-muted)] mt-1.5 truncate max-w-full">
                {conversation.handle}
              </p>
            )}

            {(isGroup ? conversation.description : conversation.bio) && (
              <p className="text-xs text-[var(--text-secondary)] mt-2.5 leading-relaxed">
                {isGroup ? conversation.description : conversation.bio}
              </p>
            )}
          </div>

          {actionError && (
            <p className="mt-3 text-left font-mono text-[10px] text-[var(--status-danger)] bg-[var(--status-danger-soft)] border border-[var(--status-danger)]/40 rounded-lg px-2.5 py-2">
              {actionError}
            </p>
          )}

          {isGroup ? (
            isAdmin && (
              <button
                type="button"
                onClick={() => setAddingMember((prev) => !prev)}
                className="mt-4 w-full min-h-[44px] md:min-h-0 py-2 rounded-lg quartz-chamfer bg-[var(--action-bg)] hover:bg-[var(--action-hover)] text-[var(--action-ink)] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addingMember ? "Close Picker" : "Add Member"}</span>
              </button>
            )
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onToggleMute?.(conversation.id)}
                className={`min-h-[44px] md:min-h-0 py-2 rounded-lg border-t border-l border-r border-b flex flex-col items-center justify-center gap-1 text-[10px] font-mono uppercase cursor-pointer transition ${
                  conversation.muted
                    ? "bg-[var(--action-bg)] border-[var(--action-bg)] text-[var(--action-ink)] font-semibold"
                    : "bg-[var(--elevated)] border-t-[var(--bevel-top)] border-l-[var(--bevel-top)] border-r-[var(--bevel-bottom)] border-b-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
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
                className="min-h-[44px] md:min-h-0 py-2 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] flex flex-col items-center justify-center gap-1 text-[10px] font-mono uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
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
                className="min-h-[44px] md:min-h-0 py-2 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] flex flex-col items-center justify-center gap-1 text-[10px] font-mono uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
              >
                <Image className="w-3.5 h-3.5" />
                <span>Media</span>
              </button>
            </div>
          )}

          {isGroup && addingMember && (
            <div className="mt-3 text-left space-y-2 p-2.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)]">
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search user to add..."
                className="w-full h-10 md:h-8 px-2.5 rounded-lg bg-[var(--canvas)]/70 border border-[var(--bevel-bottom)] focus:border-[var(--bevel-top)] text-base md:text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <div className="max-h-36 overflow-y-auto divide-y divide-[var(--bevel-bottom)]">
                {loadingCandidates ? (
                  <p className="py-3 text-center font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                    Searching...
                  </p>
                ) : candidateUsers.length === 0 ? (
                  <p className="py-3 text-center font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                    No users available
                  </p>
                ) : (
                  candidateUsers.map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleAddMember(candidate.id)}
                      className="w-full py-2 px-1.5 flex items-center justify-between gap-2 hover:bg-[var(--hover-surface)] rounded-lg text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {candidate.name}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--text-secondary)] truncate">
                          {candidate.handle}
                        </p>
                      </div>
                      <Plus className="w-3.5 h-3.5 text-[var(--text-primary)] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {isGroup && conversation.members && (
            <div className="mt-4 pt-3.5 border-t border-[var(--bevel-bottom)] space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-widest text-[var(--text-secondary)]">
                Members ({String(conversation.members.length).padStart(2, "0")})
              </p>
              <div className="space-y-2">
                {conversation.members.map((member) => {
                  const isMe = member.id === currentUserId;
                  const menuOpen = openMenuMemberId === member.id;
                  return (
                    <div key={member.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="relative w-7 h-7 rounded-full bg-[var(--elevated)] border border-[var(--bevel-top)] flex items-center justify-center font-mono text-[10px] font-medium text-[var(--text-primary)] shrink-0">
                            {member.initials}
                            {member.online && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--status-online)] border border-[var(--panel-solid)]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                              {member.name}
                              {isMe ? " (You)" : ""}
                            </p>
                            <p className="font-mono text-[9px] text-[var(--text-secondary)] truncate">
                              {member.handle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {member.isAdmin && (
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded bg-[var(--elevated)] border border-[var(--bevel-top)] text-[var(--text-primary)]">
                              Admin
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
                              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] cursor-pointer"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isAdmin && !isMe && menuOpen && (
                        <div className="ml-9 p-1.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] flex flex-col gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleAdmin(member)}
                            className="w-full px-2 py-1 rounded text-left text-[11px] text-[var(--text-primary)] hover:bg-[var(--hover-surface)] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Shield className="w-3 h-3 text-[var(--text-secondary)]" />
                            {member.isAdmin ? "Dismiss Admin" : "Make Admin"}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveMember(member.id)}
                            className="w-full px-2 py-1 rounded text-left text-[11px] text-[var(--status-danger)] hover:bg-[var(--status-danger-soft)] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <UserMinus className="w-3 h-3" />
                            Remove
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Card 2: Shared Media & Files */}
        <div id="lumio-shared-media" className="quartz-panel rounded-xl p-4 space-y-3 shrink-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)] pb-2 border-b border-[var(--bevel-bottom)]">
            SHARED MEDIA &amp; FILES
          </p>

          {sharedMedia.length === 0 && sharedFiles.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] font-mono">
              No shared media or files yet.
            </p>
          ) : (
            <>
              {sharedMedia.length > 0 && (
                <div className="grid grid-cols-2 gap-2">
                  {sharedMedia.slice(0, 4).map((media) =>
                    media.url ? (
                      <a
                        key={media.id}
                        href={media.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={media.label}
                        className="aspect-square rounded-lg border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] overflow-hidden bg-[var(--elevated)] block transition group"
                      >
                        <img
                          src={media.url}
                          alt={media.label}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                          loading="lazy"
                        />
                      </a>
                    ) : (
                      <div
                        key={media.id}
                        className="aspect-square rounded-lg border border-[var(--bevel-bottom)] bg-[var(--elevated)] flex items-end p-2"
                      >
                        <span className="font-mono text-[9px] text-[var(--text-secondary)] truncate">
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
                    const content = (
                      <>
                        <div className="w-8 h-8 rounded-lg bg-[var(--panel-solid)] border border-[var(--bevel-top)] text-[var(--text-primary)] font-mono text-[9px] font-semibold flex items-center justify-center shrink-0">
                          {ext || <FileText className="w-4 h-4" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p
                            title={file.name}
                            className="text-xs font-medium text-[var(--text-primary)] break-all"
                          >
                            {file.name}
                          </p>
                          <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                            {file.size}
                            {file.date ? ` • ${file.date}` : ""}
                          </p>
                        </div>
                        {file.url && (
                          <Download className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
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
                        className="p-2.5 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:bg-[var(--hover-surface)] flex items-center gap-2.5 transition"
                      >
                        {content}
                      </a>
                    ) : (
                      <div
                        key={file.id}
                        className="p-2.5 rounded-lg bg-[var(--elevated)] border border-[var(--bevel-bottom)] flex items-center gap-2.5"
                      >
                        {content}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Card 3: Leave Group or Mutual Groups (rendered when real data exists) */}
        {isGroup ? (
          <div className="quartz-panel rounded-xl p-4 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={handleLeaveGroup}
              className="w-full py-2 rounded-lg bg-[var(--elevated)] border-t border-l border-[var(--bevel-top)] border-r border-b border-[var(--bevel-bottom)] hover:border-[var(--status-danger)]/60 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--status-danger)] flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Leave Group</span>
            </button>
          </div>
        ) : mutualGroups.length > 0 ? (
          <div className="quartz-panel rounded-xl p-4 space-y-2.5 shrink-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)] pb-2 border-b border-[var(--bevel-bottom)]">
              MUTUAL GROUPS
            </p>
            <div className="space-y-1.5">
              {mutualGroups.map((group) => (
                <div
                  key={group}
                  className="flex items-center gap-2 text-xs text-[var(--text-primary)] px-2.5 py-2 rounded-lg bg-[var(--elevated)] border border-[var(--bevel-bottom)]"
                >
                  <Users className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />
                  <span title={group} className="truncate">
                    {group}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </aside>
    </>
  );
}
