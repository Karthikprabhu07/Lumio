import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { formatShortTime, isValidObjectId } from "../utils/chatHelpers.js";
import { formatConversation } from "../utils/chatSerializers.js";
import { uploadAvatarToCloudinary } from "./cloudinaryService.js";

const PARTICIPANT_FIELDS = "name username email bio avatar presence lastSeen publicKey";

const populateConversationQuery = (query) =>
  query
    .populate("participants", PARTICIPANT_FIELDS)
    .populate("admins", "_id")
    .populate({
      path: "lastMessage",
      populate: { path: "sender", select: "name username" },
    });

export const assertConversationMember = async (conversationId, userId) => {
  if (!isValidObjectId(conversationId)) {
    throw new AppError("Invalid conversation ID", 400);
  }

  const conversation = await Conversation.findById(conversationId);
  if (!conversation) {
    throw new AppError("Conversation not found", 404);
  }

  const isMember = conversation.participants.some(
    (id) => id.toString() === userId.toString()
  );
  if (!isMember) {
    throw new AppError("You do not have access to this conversation", 403);
  }

  return conversation;
};

export const assertConversationMemberLean = async (
  conversationId,
  userId,
  selectFields = "participants type"
) => {
  if (!isValidObjectId(conversationId)) {
    throw new AppError("Invalid conversation ID", 400);
  }

  const conversation = await Conversation.findById(conversationId)
    .select(selectFields)
    .lean();
  if (!conversation) {
    throw new AppError("Conversation not found", 404);
  }

  const targetId = userId.toString();
  const isMember = (conversation.participants || []).some(
    (id) => id.toString() === targetId
  );
  if (!isMember) {
    throw new AppError("You do not have access to this conversation", 403);
  }

  return conversation;
};

const getConversationAttachments = async (conversationIds) => {
  if (!conversationIds.length) {
    return { mediaMap: new Map(), filesMap: new Map() };
  }

  const attachmentMessages = await Message.find({
    conversation: { $in: conversationIds },
    deleted: { $ne: true },
    "attachment.type": { $in: ["image", "file"] },
  })
    .sort({ createdAt: -1 })
    .limit(200)
    .select("conversation attachment createdAt");

  const mediaMap = new Map();
  const filesMap = new Map();

  for (const msg of attachmentMessages) {
    const convId = msg.conversation.toString();
    if (msg.attachment?.type === "image") {
      const list = mediaMap.get(convId) || [];
      if (list.length < 12) {
        list.push({
          id: msg._id.toString(),
          label: msg.attachment.name || "Image",
          url: msg.attachment.url || "",
          tone: "bg-[#1D221F]",
        });
        mediaMap.set(convId, list);
      }
    } else if (msg.attachment?.type === "file") {
      const list = filesMap.get(convId) || [];
      if (list.length < 12) {
        list.push({
          id: msg._id.toString(),
          name: msg.attachment.name || "Document",
          size: msg.attachment.size || "",
          url: msg.attachment.url || "",
          date: formatShortTime(msg.createdAt),
        });
        filesMap.set(convId, list);
      }
    }
  }

  return { mediaMap, filesMap };
};

const computeMutualGroupsMap = (conversations, currentUserId) => {
  const meId = currentUserId.toString();
  const groups = conversations.filter((c) => c.type === "group");
  const mutualByOtherUser = new Map();

  for (const group of groups) {
    const participantIds = (group.participants || []).map((p) => (p._id || p).toString());
    if (!participantIds.includes(meId)) continue;
    for (const pid of participantIds) {
      if (pid === meId) continue;
      const existing = mutualByOtherUser.get(pid) || [];
      existing.push(group.name || "Untitled Group");
      mutualByOtherUser.set(pid, existing);
    }
  }

  return mutualByOtherUser;
};

export const listUserConversations = async (currentUserId) => {
  const conversations = await populateConversationQuery(
    Conversation.find({ participants: currentUserId }).sort({ lastMessageAt: -1 })
  );

  const convIds = conversations.map((c) => c._id);
  const { mediaMap, filesMap } = await getConversationAttachments(convIds);
  const mutualByOtherUser = computeMutualGroupsMap(conversations, currentUserId);

  return conversations.map((conv) => {
    const convId = conv._id.toString();
    let mutualGroups = [];
    if (conv.type === "private") {
      const other = conv.participants.find(
        (p) => (p._id || p).toString() !== currentUserId.toString()
      );
      if (other) {
        mutualGroups = mutualByOtherUser.get((other._id || other).toString()) || [];
      }
    }

    return formatConversation(conv, currentUserId, {
      mutualGroups,
      sharedMedia: mediaMap.get(convId) || [],
      sharedFiles: filesMap.get(convId) || [],
    });
  });
};

export const getConversationDetails = async (conversationId, currentUserId) => {
  await assertConversationMember(conversationId, currentUserId);

  const conv = await populateConversationQuery(Conversation.findById(conversationId));
  const { mediaMap, filesMap } = await getConversationAttachments([conv._id]);

  let mutualGroups = [];
  if (conv.type === "private") {
    const other = conv.participants.find(
      (p) => (p._id || p).toString() !== currentUserId.toString()
    );
    if (other) {
      const sharedGroups = await Conversation.find({
        type: "group",
        participants: { $all: [currentUserId, other._id || other] },
      }).select("name");
      mutualGroups = sharedGroups.map((g) => g.name || "Untitled Group");
    }
  }

  const convId = conv._id.toString();
  return formatConversation(conv, currentUserId, {
    mutualGroups,
    sharedMedia: mediaMap.get(convId) || [],
    sharedFiles: filesMap.get(convId) || [],
  });
};

export const createOrGetPrivateConversation = async (currentUserId, recipientId) => {
  if (!isValidObjectId(recipientId)) {
    throw new AppError("Invalid recipient user ID", 400);
  }

  if (recipientId.toString() === currentUserId.toString()) {
    throw new AppError("You cannot start a direct conversation with yourself", 400);
  }

  const recipient = await User.findById(recipientId).select("_id");
  if (!recipient) {
    throw new AppError("Recipient user not found", 404);
  }

  const directKey = Conversation.buildDirectKey(currentUserId, recipientId);
  let conv = await Conversation.findOne({ directKey });
  let created = false;

  if (!conv) {
    try {
      conv = await Conversation.create({
        type: "private",
        participants: [currentUserId, recipientId],
        createdBy: currentUserId,
        directKey,
        lastMessageAt: new Date(),
      });
      created = true;
    } catch (error) {
      if (error.code === 11000) {
        conv = await Conversation.findOne({ directKey });
      } else {
        throw error;
      }
    }
  }

  const details = await getConversationDetails(conv._id.toString(), currentUserId);
  return { conversation: details, created };
};

export const createGroupConversation = async (
  currentUserId,
  { name, description = "", memberIds = [] }
) => {
  const uniqueMemberIds = Array.from(
    new Set(
      (Array.isArray(memberIds) ? memberIds : [])
        .map((id) => String(id).trim())
        .filter((id) => id && id !== currentUserId.toString())
    )
  );

  for (const memberId of uniqueMemberIds) {
    if (!isValidObjectId(memberId)) {
      throw new AppError(`Invalid member ID: ${memberId}`, 400);
    }
  }

  if (uniqueMemberIds.length > 0) {
    const foundCount = await User.countDocuments({ _id: { $in: uniqueMemberIds } });
    if (foundCount !== uniqueMemberIds.length) {
      throw new AppError("One or more selected users were not found", 404);
    }
  }

  const participants = [currentUserId, ...uniqueMemberIds];

  const conv = await Conversation.create({
    type: "group",
    name: name.trim(),
    description: description.trim(),
    participants,
    admins: [currentUserId],
    createdBy: currentUserId,
    lastMessageAt: new Date(),
  });

  if (uniqueMemberIds.length > 0) {
    const creator = await User.findById(currentUserId).select("name");
    const creatorName = creator?.name || "Someone";
    await Notification.insertMany(
      uniqueMemberIds.map((recipientId) => ({
        recipient: recipientId,
        sender: currentUserId,
        conversation: conv._id,
        type: "group_invite",
        title: `Added to ${conv.name}`,
        body: `${creatorName} added you to ${conv.name}`,
      }))
    );
  }

  return getConversationDetails(conv._id.toString(), currentUserId);
};

const canManageGroupConversation = (conv, userId) => {
  if (!conv) return false;
  if (!Array.isArray(conv.admins) || conv.admins.length === 0) {
    return true;
  }
  return conv.admins.some((id) => id.toString() === userId.toString());
};

export const updateGroupMetadata = async (
  conversationId,
  currentUserId,
  { name, description, avatar }
) => {
  const conv = await assertConversationMember(conversationId, currentUserId);

  if (conv.type !== "group") {
    throw new AppError("Metadata updates are only supported for group conversations", 400);
  }

  if (!canManageGroupConversation(conv, currentUserId)) {
    throw new AppError("Only group admins can update group details", 403);
  }

  if (name !== undefined) conv.name = name.trim();
  if (description !== undefined) conv.description = description.trim();
  if (avatar !== undefined) {
    conv.avatar = {
      url: avatar.url || "",
      publicId: avatar.publicId || "",
    };
  }
  await conv.save();

  return getConversationDetails(conversationId, currentUserId);
};

export const updateGroupAvatarFile = async (conversationId, currentUserId, file) => {
  const conv = await assertConversationMember(conversationId, currentUserId);

  if (conv.type !== "group") {
    throw new AppError("Group avatar updates are only supported for group conversations", 400);
  }

  if (!canManageGroupConversation(conv, currentUserId)) {
    throw new AppError("Only group admins can update the group photo", 403);
  }

  const uploaded = await uploadAvatarToCloudinary(file, conv.avatar?.publicId || "", {
    isGroup: true,
  });
  conv.avatar = uploaded;
  await conv.save();

  return getConversationDetails(conversationId, currentUserId);
};

export const addGroupMembers = async (conversationId, currentUserId, memberIds) => {
  const conv = await assertConversationMember(conversationId, currentUserId);

  if (conv.type !== "group") {
    throw new AppError("Cannot add members to a private conversation", 400);
  }

  if (!canManageGroupConversation(conv, currentUserId)) {
    throw new AppError("Only group admins can add members", 403);
  }

  const existingIds = new Set(conv.participants.map((id) => id.toString()));
  const incomingIds = Array.from(
    new Set((Array.isArray(memberIds) ? memberIds : []).map((id) => String(id).trim()))
  ).filter((id) => id && !existingIds.has(id));

  if (incomingIds.length === 0) {
    return getConversationDetails(conversationId, currentUserId);
  }

  for (const id of incomingIds) {
    if (!isValidObjectId(id)) {
      throw new AppError(`Invalid member ID: ${id}`, 400);
    }
  }

  const validUsers = await User.find({ _id: { $in: incomingIds } }).select("_id");
  if (validUsers.length !== incomingIds.length) {
    throw new AppError("One or more users were not found", 404);
  }

  conv.participants.push(...incomingIds);
  await conv.save();

  const actor = await User.findById(currentUserId).select("name");
  const actorName = actor?.name || "An admin";
  await Notification.insertMany(
    incomingIds.map((recipientId) => ({
      recipient: recipientId,
      sender: currentUserId,
      conversation: conv._id,
      type: "group_invite",
      title: `Added to ${conv.name}`,
      body: `${actorName} added you to ${conv.name}`,
    }))
  );

  return getConversationDetails(conversationId, currentUserId);
};

export const removeGroupMember = async (
  conversationId,
  currentUserId,
  targetMemberId
) => {
  if (!isValidObjectId(targetMemberId)) {
    throw new AppError("Invalid member ID", 400);
  }

  const conv = await assertConversationMember(conversationId, currentUserId);
  if (conv.type !== "group") {
    throw new AppError("Cannot remove members from a private conversation", 400);
  }

  const meId = currentUserId.toString();
  const targetId = targetMemberId.toString();
  const isSelf = meId === targetId;

  if (!isSelf && !canManageGroupConversation(conv, currentUserId)) {
    throw new AppError("Only group admins can remove other members", 403);
  }

  const targetExists = conv.participants.some((id) => id.toString() === targetId);
  if (!targetExists) {
    throw new AppError("User is not a member of this group", 404);
  }

  if (!isSelf && conv.participants.length <= 1) {
    throw new AppError("Cannot remove the last remaining member", 400);
  }

  conv.participants = conv.participants.filter((id) => id.toString() !== targetId);
  conv.admins = conv.admins.filter((id) => id.toString() !== targetId);

  if (conv.participants.length === 0) {
    await Promise.all([
      Message.deleteMany({ conversation: conv._id }),
      Notification.deleteMany({ conversation: conv._id }),
      Conversation.deleteOne({ _id: conv._id }),
    ]);
    return { deleted: true, left: isSelf, conversationId, remainingParticipantIds: [] };
  }

  if (conv.admins.length === 0) {
    conv.admins.push(conv.participants[0]);
  }

  await conv.save();

  if (isSelf) {
    return {
      deleted: false,
      left: true,
      conversationId,
      remainingParticipantIds: conv.participants.map((id) => id.toString()),
    };
  }

  const conversation = await getConversationDetails(conversationId, currentUserId);
  return { deleted: false, left: false, conversation };
};

export const setGroupAdminStatus = async (
  conversationId,
  currentUserId,
  targetMemberId,
  makeAdmin
) => {
  if (!isValidObjectId(targetMemberId)) {
    throw new AppError("Invalid member ID", 400);
  }

  const conv = await assertConversationMember(conversationId, currentUserId);
  if (conv.type !== "group") {
    throw new AppError("Admin roles only exist in group conversations", 400);
  }

  const isRequesterAdmin = conv.admins.some(
    (id) => id.toString() === currentUserId.toString()
  );
  if (!isRequesterAdmin) {
    throw new AppError("Only group admins can manage admin roles", 403);
  }

  const targetId = targetMemberId.toString();
  const isTargetMember = conv.participants.some((id) => id.toString() === targetId);
  if (!isTargetMember) {
    throw new AppError("Target user is not a member of this group", 404);
  }

  const currentlyAdmin = conv.admins.some((id) => id.toString() === targetId);

  if (makeAdmin) {
    if (!currentlyAdmin) {
      conv.admins.push(targetId);
      await conv.save();

      if (targetId !== currentUserId.toString()) {
        await Notification.create({
          recipient: targetId,
          sender: currentUserId,
          conversation: conv._id,
          type: "admin_promoted",
          title: `Promoted in ${conv.name}`,
          body: `You are now an admin of ${conv.name}`,
        });
      }
    }
  } else {
    if (currentlyAdmin && conv.admins.length <= 1) {
      throw new AppError("A group must have at least one admin", 400);
    }
    conv.admins = conv.admins.filter((id) => id.toString() !== targetId);
    await conv.save();
  }

  return getConversationDetails(conversationId, currentUserId);
};

export const toggleMuteConversation = async (conversationId, currentUserId) => {
  const conv = await assertConversationMember(conversationId, currentUserId);
  const meId = currentUserId.toString();
  const currentlyMuted = conv.mutedBy.some((id) => id.toString() === meId);

  if (currentlyMuted) {
    conv.mutedBy = conv.mutedBy.filter((id) => id.toString() !== meId);
  } else {
    conv.mutedBy.push(currentUserId);
  }

  await conv.save();
  return getConversationDetails(conversationId, currentUserId);
};

export const markConversationAsRead = async (conversationId, currentUserId) => {
  const conv = await assertConversationMember(conversationId, currentUserId);
  const meId = currentUserId.toString();

  conv.unreadCounts.set(meId, 0);
  await conv.save();

  await Promise.all([
    Message.updateMany(
      {
        conversation: conv._id,
        deleted: { $ne: true },
        readBy: { $ne: currentUserId },
      },
      { $addToSet: { readBy: currentUserId, deliveredTo: currentUserId } }
    ),
    Notification.updateMany(
      {
        recipient: currentUserId,
        conversation: conv._id,
        read: false,
      },
      { read: true, readAt: new Date() }
    ),
  ]);

  return { conversationId: conv._id.toString(), unread: 0 };
};
