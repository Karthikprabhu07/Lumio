import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { escapeRegex, formatShortTime, isValidObjectId } from "../utils/chatHelpers.js";
import { formatMessage } from "../utils/chatSerializers.js";
import { assertConversationMember } from "./conversationService.js";

const POPULATE_MESSAGE = [
  { path: "sender", select: "name username avatar presence" },
  {
    path: "replyTo",
    select: "content deleted attachment sender",
    populate: { path: "sender", select: "name username" },
  },
];

export const getConversationMessages = async (
  conversationId,
  currentUserId,
  { limit = 50, before, q } = {}
) => {
  const conv = await assertConversationMember(conversationId, currentUserId);
  const safeLimit = Math.min(Math.max(Number(limit) || 50, 1), 100);

  const filter = {
    conversation: conv._id,
    deleted: { $ne: true },
  };

  if (before) {
    const beforeDate = new Date(before);
    if (!Number.isNaN(beforeDate.getTime())) {
      filter.createdAt = { $lt: beforeDate };
    } else if (isValidObjectId(before)) {
      const cursorMsg = await Message.findById(before).select("createdAt");
      if (cursorMsg) {
        filter.createdAt = { $lt: cursorMsg.createdAt };
      }
    }
  }

  if (q && String(q).trim()) {
    const pattern = new RegExp(escapeRegex(String(q).trim()), "i");
    filter.$or = [{ content: pattern }, { "attachment.name": pattern }];
  }

  const rawMessages = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(safeLimit + 1)
    .populate(POPULATE_MESSAGE);

  const hasMore = rawMessages.length > safeLimit;
  const pageMessages = (hasMore ? rawMessages.slice(0, safeLimit) : rawMessages).reverse();

  if (!before && !q) {
    const meId = currentUserId.toString();
    if ((conv.unreadCounts.get(meId) || 0) > 0) {
      conv.unreadCounts.set(meId, 0);
      await conv.save();
    }
    await Message.updateMany(
      {
        conversation: conv._id,
        deleted: { $ne: true },
        sender: { $ne: currentUserId },
        readBy: { $ne: currentUserId },
      },
      { $addToSet: { readBy: currentUserId, deliveredTo: currentUserId } }
    );
  }

  const participantCount = conv.participants.length;
  return {
    messages: pageMessages.map((m) => formatMessage(m, currentUserId, participantCount)),
    hasMore,
  };
};

export const createPersistedMessage = async (
  conversationId,
  currentUserId,
  { content = "", replyToId = null, attachment = null }
) => {
  const conv = await assertConversationMember(conversationId, currentUserId);

  let validReplyTo = null;
  if (replyToId) {
    if (!isValidObjectId(replyToId)) {
      throw new AppError("Invalid reply target message ID", 400);
    }
    const target = await Message.findOne({
      _id: replyToId,
      conversation: conv._id,
      deleted: { $ne: true },
    }).select("_id");
    if (!target) {
      throw new AppError("Referenced reply message was not found", 404);
    }
    validReplyTo = target._id;
  }

  const trimmedContent = typeof content === "string" ? content.trim() : "";
  const messageType = attachment?.type === "image" ? "image" : attachment?.type === "file" ? "file" : "text";

  const created = await Message.create({
    conversation: conv._id,
    sender: currentUserId,
    content: trimmedContent,
    type: messageType,
    replyTo: validReplyTo,
    ...(attachment && { attachment }),
    deliveredTo: [currentUserId],
    readBy: [currentUserId],
  });

  const meId = currentUserId.toString();
  const mutedIds = new Set(conv.mutedBy.map((id) => id.toString()));
  const otherRecipients = [];
  const participantIds = conv.participants.map((id) => id.toString());

  for (const pid of participantIds) {
    if (pid === meId) continue;
    const prevCount = conv.unreadCounts.get(pid) || 0;
    conv.unreadCounts.set(pid, prevCount + 1);
    if (!mutedIds.has(pid)) {
      otherRecipients.push(pid);
    }
  }

  conv.lastMessage = created._id;
  conv.lastMessageAt = created.createdAt;
  await conv.save();

  let savedNotifications = [];
  if (otherRecipients.length > 0) {
    const sender = await User.findById(currentUserId).select("name");
    const senderName = sender?.name || "New message";
    const isGroup = conv.type === "group";
    const previewBody =
      trimmedContent || (attachment?.name ? `Shared ${attachment.name}` : "New attachment");

    savedNotifications = await Notification.insertMany(
      otherRecipients.map((recipientId) => ({
        recipient: recipientId,
        sender: currentUserId,
        conversation: conv._id,
        message: created._id,
        type: isGroup ? "group_message" : "direct_message",
        title: isGroup ? `${senderName} in ${conv.name}` : senderName,
        body: previewBody.slice(0, 140),
      }))
    );
  }

  const populated = await Message.findById(created._id).populate(POPULATE_MESSAGE);
  return {
    message: formatMessage(populated, currentUserId, conv.participants.length),
    notifications: savedNotifications,
    participantIds,
  };
};

export const createMessage = async (
  conversationId,
  currentUserId,
  payload
) => {
  const { message } = await createPersistedMessage(conversationId, currentUserId, payload);
  return message;
};

export const updateMessage = async (messageId, currentUserId, content) => {
  if (!isValidObjectId(messageId)) {
    throw new AppError("Invalid message ID", 400);
  }

  const msg = await Message.findById(messageId);
  if (!msg || msg.deleted) {
    throw new AppError("Message not found", 404);
  }

  if (msg.sender.toString() !== currentUserId.toString()) {
    throw new AppError("You can only edit your own messages", 403);
  }

  const conv = await assertConversationMember(msg.conversation.toString(), currentUserId);

  msg.content = content.trim();
  msg.edited = true;
  msg.editedAt = new Date();
  await msg.save();

  const populated = await Message.findById(msg._id).populate(POPULATE_MESSAGE);
  const formatted = formatMessage(populated, currentUserId, conv.participants.length);

  return {
    message: formatted,
    participantIds: conv.participants.map((id) => id.toString()),
    isLastMessage: Boolean(conv.lastMessage && conv.lastMessage.toString() === msg._id.toString()),
  };
};

export const deleteMessage = async (messageId, currentUserId) => {
  if (!isValidObjectId(messageId)) {
    throw new AppError("Invalid message ID", 400);
  }

  const msg = await Message.findById(messageId);
  if (!msg || msg.deleted) {
    throw new AppError("Message not found", 404);
  }

  if (msg.sender.toString() !== currentUserId.toString()) {
    throw new AppError("You can only delete your own messages", 403);
  }

  const conv = await assertConversationMember(msg.conversation.toString(), currentUserId);

  msg.deleted = true;
  msg.deletedAt = new Date();
  await msg.save();

  let lastMessagePreview = null;
  let lastMessageTimestamp = null;

  if (conv.lastMessage && conv.lastMessage.toString() === msg._id.toString()) {
    const previousMessage = await Message.findOne({
      conversation: conv._id,
      deleted: { $ne: true },
    })
      .sort({ createdAt: -1 })
      .populate("sender", "name");

    conv.lastMessage = previousMessage ? previousMessage._id : null;
    conv.lastMessageAt = previousMessage ? previousMessage.createdAt : conv.createdAt;
    await conv.save();

    if (previousMessage) {
      const text =
        previousMessage.content ||
        (previousMessage.attachment?.name ? `Shared ${previousMessage.attachment.name}` : "");
      lastMessagePreview =
        conv.type === "group" && previousMessage.sender?.name
          ? `${previousMessage.sender.name.split(" ")[0]}: ${text}`
          : text;
      lastMessageTimestamp = formatShortTime(previousMessage.createdAt);
    } else {
      lastMessagePreview = conv.type === "group" ? "Group created" : "No messages yet";
      lastMessageTimestamp = formatShortTime(conv.createdAt);
    }
  }

  return {
    id: msg._id.toString(),
    conversationId: conv._id.toString(),
    participantIds: conv.participants.map((id) => id.toString()),
    lastMessagePreview,
    lastMessageTimestamp,
  };
};

export const markMessagesDelivered = async (
  conversationId,
  currentUserId,
  messageIds = null
) => {
  const conv = await assertConversationMember(conversationId, currentUserId);
  const filter = {
    conversation: conv._id,
    deleted: { $ne: true },
    sender: { $ne: currentUserId },
    deliveredTo: { $ne: currentUserId },
  };

  if (Array.isArray(messageIds) && messageIds.length > 0) {
    const validIds = messageIds.filter((id) => isValidObjectId(String(id)));
    if (validIds.length === 0) return { conversationId: conv._id.toString(), messageIds: [], participantIds: [] };
    filter._id = { $in: validIds };
  }

  const targets = await Message.find(filter).select("_id");
  const updatedIds = targets.map((m) => m._id.toString());

  if (updatedIds.length > 0) {
    await Message.updateMany(
      { _id: { $in: updatedIds } },
      { $addToSet: { deliveredTo: currentUserId } }
    );
  }

  return {
    conversationId: conv._id.toString(),
    userId: currentUserId.toString(),
    messageIds: updatedIds,
    participantIds: conv.participants.map((id) => id.toString()),
  };
};

export const markAllPendingMessagesDeliveredForUser = async (currentUserId) => {
  const userConvs = await Conversation.find({ participants: currentUserId }).select(
    "_id participants"
  );
  if (userConvs.length === 0) return [];

  const results = [];
  for (const conv of userConvs) {
    const targets = await Message.find({
      conversation: conv._id,
      deleted: { $ne: true },
      sender: { $ne: currentUserId },
      deliveredTo: { $ne: currentUserId },
    }).select("_id");

    if (targets.length === 0) continue;
    const messageIds = targets.map((m) => m._id.toString());
    await Message.updateMany(
      { _id: { $in: messageIds } },
      { $addToSet: { deliveredTo: currentUserId } }
    );
    results.push({
      conversationId: conv._id.toString(),
      userId: currentUserId.toString(),
      messageIds,
      participantIds: conv.participants.map((id) => id.toString()),
    });
  }

  return results;
};

export const markMessagesRead = async (
  conversationId,
  currentUserId,
  messageIds = null
) => {
  const conv = await assertConversationMember(conversationId, currentUserId);
  const filter = {
    conversation: conv._id,
    deleted: { $ne: true },
    sender: { $ne: currentUserId },
    readBy: { $ne: currentUserId },
  };

  if (Array.isArray(messageIds) && messageIds.length > 0) {
    const validIds = messageIds.filter((id) => isValidObjectId(String(id)));
    if (validIds.length > 0) {
      filter._id = { $in: validIds };
    }
  }

  const targets = await Message.find(filter).select("_id");
  const updatedIds = targets.map((m) => m._id.toString());

  if (updatedIds.length > 0) {
    await Message.updateMany(
      { _id: { $in: updatedIds } },
      { $addToSet: { readBy: currentUserId, deliveredTo: currentUserId } }
    );
  }

  const meId = currentUserId.toString();
  if ((conv.unreadCounts.get(meId) || 0) > 0) {
    conv.unreadCounts.set(meId, 0);
    await conv.save();
  }

  await Notification.updateMany(
    {
      recipient: currentUserId,
      conversation: conv._id,
      read: false,
    },
    { read: true, readAt: new Date() }
  );

  return {
    conversationId: conv._id.toString(),
    readerId: meId,
    messageIds: updatedIds,
    participantIds: conv.participants.map((id) => id.toString()),
  };
};

export const searchMessagesAcrossConversations = async (
  currentUserId,
  query = "",
  limit = 20
) => {
  const trimmed = String(query || "").trim();
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);

  const userConversations = await Conversation.find({
    participants: currentUserId,
  })
    .populate("participants", "name username")
    .select("type name participants");

  if (userConversations.length === 0) return [];

  const convNameMap = new Map();
  for (const conv of userConversations) {
    if (conv.type === "group") {
      convNameMap.set(conv._id.toString(), conv.name || "Group");
    } else {
      const other = conv.participants.find(
        (p) => (p._id || p).toString() !== currentUserId.toString()
      );
      convNameMap.set(conv._id.toString(), other?.name || "Direct Chat");
    }
  }

  const filter = {
    conversation: { $in: userConversations.map((c) => c._id) },
    deleted: { $ne: true },
  };

  if (trimmed) {
    const pattern = new RegExp(escapeRegex(trimmed), "i");
    filter.$or = [{ content: pattern }, { "attachment.name": pattern }];
  }

  const matches = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(safeLimit)
    .populate("sender", "name username");

  return matches.map((m) => {
    const formatted = formatMessage(m, currentUserId);
    return {
      ...formatted,
      convId: formatted.conversationId,
      convName: convNameMap.get(formatted.conversationId) || "Chat",
    };
  });
};
