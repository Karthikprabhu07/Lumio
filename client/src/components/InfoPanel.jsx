import { useEffect, useState } from "react";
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

      <aside className="fixed xl:static right-0 top-0 bottom-0 z-40 w-[300px] bg-[var(--sheet)] border-l border-[var(--rule)] flex flex-col h-full overflow-y-auto shrink-0">
        {/* Column Masthead */}
        <div className="px-4 py-2.5 border-b border-[var(--rule)] flex items-center justify-between shrink-0">
          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
            NOTES
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notes panel"
            className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
          >
            [CLOSE]
          </button>
        </div>

        {/* Contact or Group Dossier */}
        <div className="p-4 border-b border-[var(--rule)]">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-3">
            {isGroup ? "CHANNEL" : "CONTACT"}
          </p>

          <div className="flex items-start gap-3">
            <div className="relative w-16 h-16 rounded-[2px] bg-[var(--paper)] border border-[var(--rule-strong)] flex items-center justify-center font-serif-ledger text-xl font-medium text-[var(--ink)] shrink-0">
              {conversation.initials}
              {!isGroup && conversation.online && (
                <svg
                  viewBox="0 0 10 10"
                  className="absolute -top-1 -right-1 w-2.5 h-2.5"
                  aria-hidden="true"
                >
                  <circle cx="5" cy="5" r="4" fill="var(--signal)" />
                </svg>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <h3
                title={conversation.name}
                className="font-serif-ledger text-[26px] leading-[1.1] font-normal text-[var(--ink)] break-words"
              >
                {conversation.name}
              </h3>
              {conversation.handle && (
                <p
                  title={conversation.handle}
                  className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)] mt-1 truncate"
                >
                  {conversation.handle}
                </p>
              )}
              {!isGroup && (
                <p className="font-mono text-[10px] uppercase tracking-[0.08em] mt-1">
                  <span
                    className={
                      conversation.online
                        ? "text-[var(--signal)] font-semibold"
                        : "text-[var(--ink-2)]"
                    }
                  >
                    {conversation.online ? "LIT · ACTIVE" : "DIM · OFFLINE"}
                  </span>
                </p>
              )}
            </div>
          </div>

          {(isGroup ? conversation.description : conversation.bio) && (
            <p className="font-serif-ledger text-[15px] leading-relaxed text-[var(--ink-2)] mt-3">
              {isGroup ? conversation.description : conversation.bio}
            </p>
          )}

          {actionError && (
            <p className="mt-3 p-2.5 border border-[var(--signal)] rounded-[2px] bg-[var(--paper)] font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--signal)]">
              ERR: {actionError}
            </p>
          )}

          {isGroup ? (
            isAdmin && (
              <button
                type="button"
                onClick={() => setAddingMember((prev) => !prev)}
                className="mt-4 w-full py-2 px-3 rounded-[2px] border border-[var(--rule-strong)] text-[var(--ink)] hover:bg-[var(--ink)] hover:text-[var(--paper)] font-mono text-[11px] uppercase tracking-[0.08em] flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>{addingMember ? "CLOSE PICKER" : "ADD MEMBER"}</span>
                <span>{addingMember ? "−" : "+"}</span>
              </button>
            )
          ) : (
            <div className="mt-4 pt-3 border-t border-[var(--rule)] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onToggleMute?.(conversation.id)}
                className={`font-mono text-[11px] uppercase tracking-[0.08em] cursor-pointer ${
                  conversation.muted
                    ? "text-[var(--signal)] font-semibold underline underline-offset-4"
                    : "text-[var(--ink-2)] hover:text-[var(--ink)]"
                }`}
              >
                {conversation.muted ? "UNMUTE" : "MUTE"}
              </button>
              <button
                type="button"
                onClick={onOpenSearch}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
              >
                SEARCH
              </button>
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById("lumio-shared-media");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
              >
                MEDIA
              </button>
            </div>
          )}

          {isGroup && addingMember && (
            <div className="mt-3 p-2.5 border border-[var(--rule-strong)] rounded-[2px] bg-[var(--paper)] space-y-2">
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search user to add…"
                className="w-full h-8 px-2 bg-[var(--sheet)] border border-[var(--rule)] focus:border-[var(--signal)] font-serif-ledger text-sm text-[var(--ink)] placeholder:italic placeholder:text-[var(--ink-2)] focus:outline-none"
              />
              <div className="max-h-36 overflow-y-auto divide-y divide-[var(--rule)]">
                {loadingCandidates ? (
                  <p className="py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                    SEARCHING…
                  </p>
                ) : candidateUsers.length === 0 ? (
                  <p className="py-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
                    NO USERS AVAILABLE
                  </p>
                ) : (
                  candidateUsers.map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleAddMember(candidate.id)}
                      className="w-full py-2 px-1 flex items-center justify-between gap-2 hover:bg-[var(--sheet)] text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p
                          title={candidate.name}
                          className="font-serif-ledger text-sm text-[var(--ink)] truncate"
                        >
                          {candidate.name}
                        </p>
                        <p className="font-mono text-[10px] uppercase text-[var(--ink-2)] truncate">
                          {candidate.handle}
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-[var(--signal)] shrink-0">
                        + ADD
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Group Members */}
        {isGroup && conversation.members && (
          <div className="p-4 border-b border-[var(--rule)]">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-3">
              MEMBERS ({String(conversation.members.length).padStart(2, "0")})
            </p>
            <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
              {conversation.members.map((member) => {
                const isMe = member.id === currentUserId;
                const menuOpen = openMenuMemberId === member.id;
                return (
                  <div key={member.id} className="py-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-7 h-7 rounded-[2px] bg-[var(--paper)] border border-[var(--rule)] flex items-center justify-center font-mono text-[10px] uppercase text-[var(--ink)] shrink-0">
                          {member.initials}
                          {member.online && (
                            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-[var(--signal)]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p
                            title={member.name}
                            className="font-serif-ledger text-[15px] text-[var(--ink)] truncate"
                          >
                            {member.name}
                            {isMe ? " (You)" : ""}
                          </p>
                          <p className="font-mono text-[10px] uppercase text-[var(--ink-2)] truncate">
                            {member.handle}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {member.isAdmin && (
                          <span className="font-mono text-[9px] uppercase tracking-[0.08em] px-1 py-0.5 border border-[var(--rule-strong)] rounded-[2px] text-[var(--ink)]">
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
                            className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--ink-2)] hover:text-[var(--ink)] cursor-pointer"
                          >
                            {menuOpen ? "[−]" : "[…]"}
                          </button>
                        )}
                      </div>
                    </div>

                    {isAdmin && !isMe && menuOpen && (
                      <div className="ml-9 p-2 border border-[var(--rule)] rounded-[2px] bg-[var(--paper)] flex flex-col gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleAdmin(member)}
                          className="text-left font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--ink)] hover:text-[var(--signal)] cursor-pointer"
                        >
                          {member.isAdmin ? "DISMISS ADMIN" : "MAKE ADMIN"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveMember(member.id)}
                          className="text-left font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--signal)] hover:underline cursor-pointer"
                        >
                          REMOVE MEMBER
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Real Shared Media & Files */}
        {(sharedMedia.length > 0 || sharedFiles.length > 0) && (
          <div id="lumio-shared-media" className="p-4 border-b border-[var(--rule)] space-y-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)]">
              MEDIA &amp; FILES
            </p>

            {sharedMedia.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {sharedMedia.map((media) =>
                  media.url ? (
                    <a
                      key={media.id}
                      href={media.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={media.label}
                      className="block border border-[var(--rule)] hover:border-[var(--rule-strong)] rounded-[2px] bg-[var(--paper)] overflow-hidden transition-colors"
                    >
                      <img
                        src={media.url}
                        alt={media.label}
                        className="aspect-square w-full object-cover"
                        loading="lazy"
                      />
                      {media.label && (
                        <p className="px-1.5 py-1 border-t border-[var(--rule)] font-mono text-[9px] uppercase text-[var(--ink-2)] truncate">
                          {media.label}
                        </p>
                      )}
                    </a>
                  ) : (
                    <div
                      key={media.id}
                      className="aspect-square border border-[var(--rule)] rounded-[2px] bg-[var(--paper)] flex items-end p-1.5"
                    >
                      <span
                        title={media.label}
                        className="font-mono text-[9px] uppercase text-[var(--ink-2)] truncate"
                      >
                        {media.label}
                      </span>
                    </div>
                  )
                )}
              </div>
            )}

            {sharedFiles.length > 0 && (
              <div className="divide-y divide-[var(--rule)] border-t border-b border-[var(--rule)]">
                {sharedFiles.map((file) => {
                  const ext = getFileExtension(file.name);
                  const rowBody = (
                    <>
                      <div className="flex items-baseline gap-2 min-w-0">
                        <span className="font-mono text-[10px] uppercase text-[var(--ink-2)] shrink-0">
                          [{ext}]
                        </span>
                        <span
                          title={file.name}
                          className="font-serif-ledger text-sm text-[var(--ink)] truncate"
                        >
                          {file.name}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] uppercase text-[var(--ink-2)] tabular-nums shrink-0">
                        {file.size || file.date}
                      </span>
                    </>
                  );

                  return file.url ? (
                    <a
                      key={file.id}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={file.name}
                      className="py-2 flex items-baseline justify-between gap-2 hover:bg-[var(--paper)] transition-colors"
                    >
                      {rowBody}
                    </a>
                  ) : (
                    <div
                      key={file.id}
                      className="py-2 flex items-baseline justify-between gap-2"
                    >
                      {rowBody}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Mutual Channels (Only when derivable from real data) */}
        {!isGroup && mutualGroups.length > 0 && (
          <div className="p-4 border-b border-[var(--rule)]">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--ink-2)] mb-2.5">
              MUTUAL CHANNELS
            </p>
            <div className="divide-y divide-[var(--rule)] border-t border-[var(--rule)]">
              {mutualGroups.map((group) => (
                <div
                  key={group}
                  className="py-2 font-serif-ledger text-[15px] text-[var(--ink)] truncate"
                  title={group}
                >
                  {group}
                </div>
              ))}
            </div>
          </div>
        )}

        {isGroup && (
          <div className="p-4 mt-auto">
            <button
              type="button"
              disabled={busy}
              onClick={handleLeaveGroup}
              className="w-full py-2 px-3 rounded-[2px] border border-[var(--rule-strong)] text-[var(--signal)] hover:bg-[var(--signal)] hover:text-[var(--signal-ink)] font-mono text-[11px] uppercase tracking-[0.08em] transition-colors cursor-pointer"
            >
              LEAVE GROUP
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
