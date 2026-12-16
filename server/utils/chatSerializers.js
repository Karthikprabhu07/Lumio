import { getInitials } from "./userHelpers.js";
import { formatShortTime } from "./chatHelpers.js";

export const formatMessage = (
  msgDoc,
  currentUserId,
  participantCount = 2,
  { senderOverride = null, replyToOverride = null, clientTempId = null } = {}
) => {
  if (!msgDoc) return null;
  const msg = typeof msgDoc.toObject === "function" ? msgDoc.toObject() : msgDoc;

  const senderObj =
    senderOverride ||
    (msg.sender && typeof msg.sender === "object" ? msg.sender : null);
  const senderId = senderObj?._id
    ? senderObj._id.toString()
    : senderObj?.id
      ? String(senderObj.id)
      : String(msg.sender);
  const senderName = senderObj?.name || "Unknown User";

  const readByIds = (msg.readBy || []).map((id) => id.toString());
  const deliveredIds = (msg.deliveredTo || []).map((id) => id.toString());

  let status = "sent";
  const othersReadCount = readByIds.filter((id) => id !== senderId).length;
  const othersDeliveredCount = deliveredIds.filter((id) => id !== senderId).length;

  if (othersReadCount > 0 || (participantCount <= 1 && readByIds.includes(senderId))) {
    status = "read";
  } else if (othersDeliveredCount > 0) {
    status = "delivered";
  }

  const replySource =
    replyToOverride ||
    (msg.replyTo && typeof msg.replyTo === "object" ? msg.replyTo : null);

  let replyTo = null;
  if (replySource) {
    const replySender =
      replySource.sender && typeof replySource.sender === "object"
        ? replySource.sender.name
        : "User";
    replyTo = {
      id: replySource._id?.toString(),
      senderName: replySender,
      isEncrypted: Boolean(replySource.isEncrypted && !replySource.deleted),
      iv: replySource.deleted ? null : replySource.iv || null,
      content: replySource.deleted
        ? "Message deleted"
        : replySource.content || replySource.attachment?.name || "Attachment",
    };
  }

  const hasAttachment = Boolean(msg.attachment && (msg.attachment.url || msg.attachment.name));

  return {
    id: msg._id.toString(),
    ...(clientTempId && { clientTempId }),
    conversationId: msg.conversation?.toString(),
    senderId,
    senderName,
    senderInitials: getInitials(senderName),
    content: msg.content || "",
    isEncrypted: Boolean(msg.isEncrypted),
    iv: msg.iv || null,
    type: msg.type || "text",
    timestamp: formatShortTime(msg.createdAt),
    createdAt: msg.createdAt,
    status,
    edited: Boolean(msg.edited),
    editedAt: msg.editedAt || null,
    ...(replyTo && { replyTo }),
    ...(hasAttachment && {
      attachment: {
        type: msg.attachment.type,
        url: msg.attachment.url,
        name: msg.attachment.name,
        size: msg.attachment.size,
      },
    }),
    isOwn: currentUserId ? senderId === currentUserId.toString() : false,
  };
};

export const formatConversation = (
  convDoc,
  currentUserId,
  { mutualGroups = [], sharedMedia = [], sharedFiles = [] } = {}
) => {
  if (!convDoc) return null;
  const conv = typeof convDoc.toObject === "function" ? convDoc.toObject() : convDoc;
  const meId = currentUserId.toString();

  const participants = (conv.participants || []).map((p) => {
    const obj = typeof p === "object" ? p : { _id: p, name: "User", username: "user" };
    const id = obj._id.toString();
    return {
      id,
      name: obj.name || "Unknown User",
      username: obj.username || "user",
      handle: `@${obj.username || "user"}`,
      initials: getInitials(obj.name || "User"),
      online: obj.presence === "online",
      presence: obj.presence || "offline",
      bio: obj.bio || "",
      email: obj.email || "",
      avatar: obj.avatar || { url: "", publicId: "" },
      avatarUrl: obj.avatar?.url || "",
      publicKey: obj.publicKey || null,
    };
  });

  const adminIds = new Set((conv.admins || []).map((a) => (a._id || a).toString()));
  const mutedIds = new Set((conv.mutedBy || []).map((m) => (m._id || m).toString()));

  let unread = 0;
  if (conv.unreadCounts instanceof Map) {
    unread = conv.unreadCounts.get(meId) || 0;
  } else if (conv.unreadCounts && typeof conv.unreadCounts === "object") {
    unread = conv.unreadCounts[meId] || 0;
  }

  let lastMessageText = "No messages yet";
  let lastMessageMeta = null;
  if (conv.lastMessage && typeof conv.lastMessage === "object" && !conv.lastMessage.deleted) {
    const lm = conv.lastMessage;
    const isLastEncrypted = Boolean(lm.isEncrypted);
    const lmText = isLastEncrypted
      ? "Encrypted message"
      : lm.content || (lm.attachment?.name ? `Shared ${lm.attachment.name}` : "");
    if (conv.type === "group" && lm.sender && typeof lm.sender === "object") {
      const firstName = (lm.sender.name || "Member").split(" ")[0];
      lastMessageText = `${firstName}: ${lmText}`;
    } else {
      lastMessageText = lmText || "No messages yet";
    }

    lastMessageMeta = {
      content: lm.content || "",
      isEncrypted: isLastEncrypted,
      iv: lm.iv || null,
      senderId: lm.sender?._id?.toString() || lm.sender?.toString() || null,
      senderName: lm.sender?.name || "",
      attachmentName: lm.attachment?.name || "",
    };
  } else if (conv.type === "group") {
    lastMessageText = "Group created";
  }

  if (conv.type === "private") {
    const otherUser = participants.find((p) => p.id !== meId) || participants[0];
    return {
      id: conv._id.toString(),
      type: "private",
      name: otherUser?.name || "Direct Chat",
      handle: otherUser?.handle || "@user",
      initials: otherUser?.initials || "U",
      avatarUrl: otherUser?.avatarUrl || otherUser?.avatar?.url || "",
      online: Boolean(otherUser?.online),
      presence: otherUser?.presence || "offline",
      bio: otherUser?.bio || "",
      otherUserId: otherUser?.id || null,
      otherUserPublicKey: otherUser?.publicKey || null,
      lastMessage: lastMessageText,
      lastMessageMeta,
      timestamp: formatShortTime(conv.lastMessageAt || conv.updatedAt || conv.createdAt),
      lastMessageAt: conv.lastMessageAt || conv.updatedAt || conv.createdAt,
      unread,
      muted: mutedIds.has(meId),
      typing: false,
      participants,
      sharedMedia,
      sharedFiles,
      mutualGroups,
    };
  }

  const members = participants.map((p) => ({
    ...p,
    isAdmin: adminIds.has(p.id),
  }));
  const onlineCount = members.filter((m) => m.online).length;

  return {
    id: conv._id.toString(),
    type: "group",
    name: conv.name || "Untitled Group",
    handle: `${members.length} ${members.length === 1 ? "MEMBER" : "MEMBERS"} • ${onlineCount} ONLINE`,
    initials: getInitials(conv.name || "Group"),
    avatar: conv.avatar || { url: "", publicId: "" },
    avatarUrl: conv.avatar?.url || "",
    online: onlineCount > 0,
    description: conv.description || "",
    createdBy: conv.createdBy?.toString() || null,
    isCurrentUserAdmin: adminIds.has(meId),
    canManageGroup: adminIds.size === 0 || adminIds.has(meId),
    lastMessage: lastMessageText,
    lastMessageMeta,
    timestamp: formatShortTime(conv.lastMessageAt || conv.updatedAt || conv.createdAt),
    lastMessageAt: conv.lastMessageAt || conv.updatedAt || conv.createdAt,
    unread,
    muted: mutedIds.has(meId),
    typing: false,
    members,
    admins: Array.from(adminIds),
    sharedMedia,
    sharedFiles,
  };
};

export const formatNotification = (doc) => {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: obj._id.toString(),
    type: obj.type,
    title: obj.title,
    body: obj.body || "",
    read: Boolean(obj.read),
    conversationId: obj.conversation ? obj.conversation.toString() : null,
    messageId: obj.message ? obj.message.toString() : null,
    senderId: obj.sender ? (obj.sender._id || obj.sender).toString() : null,
    createdAt: obj.createdAt,
    timestamp: formatShortTime(obj.createdAt),
  };
};
