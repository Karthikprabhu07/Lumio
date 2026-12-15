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
        className="xl:hidden fixed inset-0 bg-[var(--backdrop-overlay)] backdrop-blur-sm z-30"
      />

      <aside className="fixed xl:static right-0 top-0 bottom-0 z-40 w-[280px] p-3 xl:p-0 bg-[var(--bg-canvas)]/95 xl:bg-transparent backdrop-blur-xl xl:backdrop-blur-none border-l xl:border-l-0 border-[var(--border-specular)] flex flex-col gap-3 h-full overflow-y-auto shrink-0">
        {/* Card 1: Contact Profile / Group Directory */}
        <div className="glass-panel glass-border-top p-4 shrink-0">
          <div className="flex items-center justify-between mb-3.5">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
              {isGroup ? "GROUP DOSSIER" : "CONTACT DOSSIER"}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col items-center text-center">
            <div className="relative w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-gold-soft)] flex items-center justify-center font-display text-2xl text-[var(--text-primary)]">
              {conversation.initials}
              {!isGroup && conversation.online && (
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-card-solid)]" />
              )}
            </div>

            <h3
              title={conversation.name}
              className="mt-3 font-display text-2xl leading-tight text-[var(--text-primary)] max-w-full truncate"
            >
              {conversation.name}
            </h3>

            <span
              className={`mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border font-mono text-[9px] uppercase tracking-wider ${
                !isGroup && conversation.online
                  ? "border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] text-[var(--accent-gold)]"
                  : "border-[var(--border-specular)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]"
              }`}
            >
              {isGroup
                ? `GROUP • ${conversation.members?.length || 0} MEMBERS`
                : conversation.online
                  ? "ONLINE • DIRECT"
                  : "OFFLINE • DIRECT"}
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
            <p className="mt-3 text-left font-mono text-[10px] text-[var(--status-unread)] bg-[var(--status-unread-soft)] border border-[var(--status-unread)]/40 rounded-xl px-2.5 py-2">
              {actionError}
            </p>
          )}

          {isGroup ? (
            isAdmin && (
              <button
                type="button"
                onClick={() => setAddingMember((prev) => !prev)}
                className="mt-4 w-full py-2 rounded-xl border border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] hover:bg-[var(--accent-gold-badge)] text-[var(--accent-gold)] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5" />
                {addingMember ? "Close Picker" : "Add Member"}
              </button>
            )
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onToggleMute?.(conversation.id)}
                className={`py-2 rounded-xl border flex flex-col items-center gap-1 text-[10px] font-mono uppercase cursor-pointer transition ${
                  conversation.muted
                    ? "bg-[var(--accent-gold-tint)] border-[var(--border-gold-soft)] text-[var(--accent-gold)]"
                    : "bg-[var(--bg-elevated)]/70 border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {conversation.muted ? (
                  <Volume2 className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{conversation.muted ? "Muted" : "Mute"}</span>
              </button>

              <button
                type="button"
                onClick={onOpenSearch}
                className="py-2 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] flex flex-col items-center gap-1 text-[10px] font-mono uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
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
                className="py-2 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] flex flex-col items-center gap-1 text-[10px] font-mono uppercase text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition"
              >
                <Image className="w-3.5 h-3.5" />
                <span>Media</span>
              </button>
            </div>
          )}

          {isGroup && addingMember && (
            <div className="mt-3 text-left space-y-2 p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)]">
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search user to add..."
                className="w-full h-8 px-2.5 rounded-lg bg-[var(--bg-canvas)]/60 border border-[var(--border-specular)] focus:border-[var(--border-gold-soft)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <div className="max-h-36 overflow-y-auto divide-y divide-[var(--border-specular)]">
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
                      className="w-full py-2 px-1.5 flex items-center justify-between gap-2 hover:bg-[var(--bg-hover)] rounded-lg text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                          {candidate.name}
                        </p>
                        <p className="font-mono text-[10px] text-[var(--text-secondary)] truncate">
                          {candidate.handle}
                        </p>
                      </div>
                      <Plus className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {isGroup && conversation.members && (
            <div className="mt-4 pt-3.5 border-t border-[var(--border-specular)] space-y-2.5">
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
                          <div className="relative w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-specular)] flex items-center justify-center font-mono text-[10px] font-semibold text-[var(--text-primary)] shrink-0">
                            {member.initials}
                            {member.online && (
                              <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[var(--status-online)] ring-2 ring-[var(--bg-card-solid)]" />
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
                            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded border border-[var(--border-gold-soft)] bg-[var(--accent-gold-tint)] text-[var(--accent-gold)]">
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
                              className="p-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                            >
                              <MoreHorizontal className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {isAdmin && !isMe && menuOpen && (
                        <div className="ml-9 p-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] flex flex-col gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleToggleAdmin(member)}
                            className="w-full px-2 py-1 rounded-lg text-left text-[11px] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Shield className="w-3 h-3 text-[var(--accent-gold)]" />
                            {member.isAdmin ? "Dismiss Admin" : "Make Admin"}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleRemoveMember(member.id)}
                            className="w-full px-2 py-1 rounded-lg text-left text-[11px] text-[var(--status-unread)] hover:bg-[var(--status-unread-soft)] inline-flex items-center gap-1.5 cursor-pointer"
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

        {/* Card 2: Assets (Shared Media 2x2 Grid & Unclipped Files) */}
        <div id="lumio-shared-media" className="glass-panel glass-border-top p-4 space-y-3 shrink-0">
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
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
                        className="aspect-square rounded-xl border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] overflow-hidden bg-[var(--bg-elevated)] block transition group"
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
                        className="aspect-square rounded-xl border border-[var(--border-specular)] bg-[var(--bg-elevated)] flex items-end p-2"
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
                        <div className="w-8 h-8 rounded-lg bg-[var(--accent-gold-badge)] text-[var(--accent-gold)] font-mono text-[9px] font-bold flex items-center justify-center shrink-0">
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
                          <Download className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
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
                        className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/65 border border-[var(--border-specular)] hover:border-[var(--border-gold-soft)] flex items-center gap-2.5 transition"
                      >
                        {content}
                      </a>
                    ) : (
                      <div
                        key={file.id}
                        className="p-2.5 rounded-xl bg-[var(--bg-elevated)]/65 border border-[var(--border-specular)] flex items-center gap-2.5"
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

        {/* Card 3: Mutual Channels or Group Exit */}
        <div className="glass-panel glass-border-top p-4 shrink-0">
          {isGroup ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleLeaveGroup}
              className="w-full py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-specular)] hover:border-[var(--status-unread)]/70 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--status-unread)] flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Group
            </button>
          ) : (
            <div className="space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--text-secondary)]">
                MUTUAL CHANNELS
              </p>
              {mutualGroups.length > 0 ? (
                <div className="space-y-1.5">
                  {mutualGroups.map((group) => (
                    <div
                      key={group}
                      className="flex items-center gap-2 text-xs text-[var(--text-primary)] px-2.5 py-2 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-specular)]"
                    >
                      <Users className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0" />
                      <span className="truncate">{group}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-mono text-[10px] text-[var(--text-muted)]">
                  No mutual channels yet.
                </p>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
