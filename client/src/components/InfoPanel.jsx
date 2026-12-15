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
} from "lucide-react";
import { searchUsersRequest } from "../services/chatService";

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
    if (inviteOpenSignal > 0 && conversation?.type === "group" && conversation?.isCurrentUserAdmin) {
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
        className="xl:hidden fixed inset-0 bg-black/60 z-30"
      />

      <aside className="fixed xl:static right-0 top-0 bottom-0 z-40 w-[290px] bg-[#0F0F0E] border-l border-[#282825] flex flex-col h-full overflow-y-auto shrink-0">
        <div className="h-14 px-4 border-b border-[#282825] flex items-center justify-between shrink-0">
          <span className="font-mono text-[10px] uppercase tracking-widest text-[#8E8D86]">
            {isGroup ? "Group Directory" : "Contact Dossier"}
          </span>
          <button
            onClick={onClose}
            aria-label="Close panel"
            className="p-1.5 rounded-lg text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 border-b border-[#282825] flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-xl bg-[#161614] border border-[#282825] flex items-center justify-center font-mono text-lg font-semibold text-[#F4F1EA]">
            {conversation.initials}
          </div>
          <h3 className="mt-3 text-base font-semibold text-[#F4F1EA]">
            {conversation.name}
          </h3>
          <p className="font-mono text-[10px] uppercase text-[#8E8D86] mt-0.5">
            {conversation.handle}
          </p>
          {(isGroup ? conversation.description : conversation.bio) && (
            <p className="text-xs text-[#8E8D86] mt-2.5 leading-relaxed">
              {isGroup ? conversation.description : conversation.bio}
            </p>
          )}

          {actionError && (
            <p className="mt-3 w-full text-left font-mono text-[10px] text-[#FF5722] bg-[#161614] border border-[#FF5722]/50 rounded-lg px-2.5 py-1.5">
              {actionError}
            </p>
          )}

          {isGroup ? (
            isAdmin && (
              <button
                type="button"
                onClick={() => setAddingMember((prev) => !prev)}
                className="mt-4 w-full py-2 rounded-lg bg-[#F4F1EA] hover:bg-white text-[#111110] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition"
              >
                <Plus className="w-3.5 h-3.5" /> {addingMember ? "Close Picker" : "Add Member"}
              </button>
            )
          ) : (
            <div className="mt-4 grid grid-cols-3 gap-2 w-full">
              <button
                type="button"
                onClick={() => onToggleMute?.(conversation.id)}
                className={`py-2 rounded-lg border flex flex-col items-center gap-1 text-[10px] font-mono uppercase cursor-pointer transition ${
                  conversation.muted
                    ? "bg-[#1E1E1B] border-[#FF5722] text-[#F4F1EA]"
                    : "bg-[#161614] border-[#282825] hover:border-[#3A3A35] text-[#8E8D86] hover:text-[#F4F1EA]"
                }`}
              >
                {conversation.muted ? (
                  <Volume2 className="w-3.5 h-3.5 text-[#FF5722]" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" />
                )}
                <span>{conversation.muted ? "Muted" : "Mute"}</span>
              </button>
              <button
                type="button"
                onClick={onOpenSearch}
                className="py-2 rounded-lg bg-[#161614] border border-[#282825] hover:border-[#3A3A35] flex flex-col items-center gap-1 text-[10px] font-mono uppercase text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer transition"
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
                className="py-2 rounded-lg bg-[#161614] border border-[#282825] hover:border-[#3A3A35] flex flex-col items-center gap-1 text-[10px] font-mono uppercase text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer transition"
              >
                <Image className="w-3.5 h-3.5" />
                <span>Media</span>
              </button>
            </div>
          )}

          {isGroup && addingMember && (
            <div className="mt-3 w-full text-left space-y-2 p-2.5 rounded-xl bg-[#161614] border border-[#282825]">
              <input
                type="text"
                value={memberQuery}
                onChange={(e) => setMemberQuery(e.target.value)}
                placeholder="Search user to add..."
                className="w-full h-8 px-2.5 rounded-lg bg-[#0F0F0E] border border-[#282825] focus:border-[#F4F1EA] text-xs text-[#F4F1EA] focus:outline-none"
              />
              <div className="max-h-36 overflow-y-auto divide-y divide-[#282825]/60">
                {loadingCandidates ? (
                  <p className="py-3 text-center font-mono text-[10px] uppercase text-[#8E8D86]">
                    Searching...
                  </p>
                ) : candidateUsers.length === 0 ? (
                  <p className="py-3 text-center font-mono text-[10px] uppercase text-[#8E8D86]">
                    No users available
                  </p>
                ) : (
                  candidateUsers.map((candidate) => (
                    <button
                      key={candidate.id}
                      type="button"
                      disabled={busy}
                      onClick={() => handleAddMember(candidate.id)}
                      className="w-full py-2 px-1.5 flex items-center justify-between gap-2 hover:bg-[#1E1E1B] rounded text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#F4F1EA] truncate">
                          {candidate.name}
                        </p>
                        <p className="font-mono text-[10px] text-[#8E8D86] truncate">
                          {candidate.handle}
                        </p>
                      </div>
                      <Plus className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {isGroup && conversation.members && (
          <div className="p-4 border-b border-[#282825]">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#8E8D86] mb-3">
              Members ({String(conversation.members.length).padStart(2, "0")})
            </p>
            <div className="space-y-2.5">
              {conversation.members.map((member) => {
                const isMe = member.id === currentUserId;
                const menuOpen = openMenuMemberId === member.id;
                return (
                  <div key={member.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-8 h-8 rounded-[8px] bg-[#161614] border border-[#282825] flex items-center justify-center font-mono text-[10px] text-[#F4F1EA] shrink-0">
                          {member.initials}
                          {member.online && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#22C55E] ring-2 ring-[#0F0F0E]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-[#F4F1EA] truncate">
                            {member.name}
                            {isMe ? " (You)" : ""}
                          </p>
                          <p className="font-mono text-[10px] text-[#8E8D86] truncate">
                            {member.handle}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {member.isAdmin && (
                          <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 rounded border border-[#282825] text-[#F4F1EA]">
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
                            className="p-1 text-[#8E8D86] hover:text-[#F4F1EA] cursor-pointer"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isAdmin && !isMe && menuOpen && (
                      <div className="ml-10 p-1.5 rounded-lg bg-[#161614] border border-[#282825] flex flex-col gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleToggleAdmin(member)}
                          className="w-full px-2 py-1.5 rounded text-left text-[11px] text-[#F4F1EA] hover:bg-[#1E1E1B] inline-flex items-center gap-2 cursor-pointer"
                        >
                          <Shield className="w-3 h-3 text-[#8E8D86]" />
                          {member.isAdmin ? "Dismiss Admin" : "Make Admin"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleRemoveMember(member.id)}
                          className="w-full px-2 py-1.5 rounded text-left text-[11px] text-[#FF5722] hover:bg-[#1E1E1B] inline-flex items-center gap-2 cursor-pointer"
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

        {!isGroup && conversation.sharedMedia && conversation.sharedMedia.length > 0 && (
          <div id="lumio-shared-media" className="p-4 border-b border-[#282825]">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#8E8D86] mb-3">
              Shared Media
            </p>
            <div className="grid grid-cols-3 gap-2">
              {conversation.sharedMedia.map((media) =>
                media.url ? (
                  <a
                    key={media.id}
                    href={media.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="aspect-square rounded-lg border border-[#282825] overflow-hidden bg-[#161614] block hover:border-[#F4F1EA]/50 transition"
                    title={media.label}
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
                    className={`aspect-square rounded-lg border border-[#282825] ${media.tone || "bg-[#161614]"} flex items-end p-1.5`}
                  >
                    <span className="font-mono text-[8px] text-[#8E8D86] truncate">
                      {media.label}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        {conversation.sharedFiles && conversation.sharedFiles.length > 0 && (
          <div className="p-4 border-b border-[#282825]">
            <p className="font-mono text-[10px] uppercase tracking-widest text-[#8E8D86] mb-3">
              Files
            </p>
            <div className="space-y-2">
              {conversation.sharedFiles.map((file) =>
                file.url ? (
                  <a
                    key={file.id}
                    href={file.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={file.name}
                    className="p-2.5 rounded-lg bg-[#161614] border border-[#282825] hover:border-[#F4F1EA]/50 flex items-center gap-2.5 transition"
                  >
                    <FileText className="w-4 h-4 text-[#FF5722] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#F4F1EA] truncate">
                        {file.name}
                      </p>
                      <p className="font-mono text-[10px] text-[#8E8D86]">
                        {file.size} • {file.date}
                      </p>
                    </div>
                  </a>
                ) : (
                  <div
                    key={file.id}
                    className="p-2.5 rounded-lg bg-[#161614] border border-[#282825] flex items-center gap-2.5"
                  >
                    <FileText className="w-4 h-4 text-[#FF5722] shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#F4F1EA] truncate">
                        {file.name}
                      </p>
                      <p className="font-mono text-[10px] text-[#8E8D86]">
                        {file.size} • {file.date}
                      </p>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        )}

        <div className="p-4 mt-auto">
          {isGroup ? (
            <button
              type="button"
              disabled={busy}
              onClick={handleLeaveGroup}
              className="w-full py-2 rounded-lg bg-[#161614] border border-[#282825] hover:border-[#FF5722] text-xs font-medium text-[#8E8D86] hover:text-[#FF5722] flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" /> Leave Group
            </button>
          ) : (
            <div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-[#8E8D86] mb-2.5">
                Mutual Groups
              </p>
              {conversation.mutualGroups && conversation.mutualGroups.length > 0 ? (
                <div className="space-y-1.5">
                  {conversation.mutualGroups.map((group) => (
                    <div
                      key={group}
                      className="flex items-center gap-2 text-xs text-[#F4F1EA] px-2.5 py-2 rounded-lg bg-[#161614] border border-[#282825]"
                    >
                      <Users className="w-3.5 h-3.5 text-[#8E8D86]" />
                      <span>{group}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="font-mono text-[10px] uppercase text-[#8E8D86]">
                  No mutual groups
                </p>
              )}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
