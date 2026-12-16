import { formatNotification } from "../utils/chatSerializers.js";
import { getIO } from "./ioInstance.js";

const targetConversationAndParticipants = (io, conversationId, participantIds = []) => {
  let emitter = io.to(`conv:${conversationId}`);
  for (const pid of participantIds) {
    emitter = emitter.to(`user:${pid}`);
  }
  return emitter;
};

export const broadcastChatReceive = (
  ioOrNull,
  { conversationId, message, participantIds = [] }
) => {
  const io = ioOrNull || getIO();
  if (!io) return;

  targetConversationAndParticipants(io, conversationId, participantIds).emit(
    "chat:receive",
    {
      conversationId,
      message,
    }
  );
};

export const broadcastNotifications = (ioOrNull, notifications = []) => {
  const io = ioOrNull || getIO();
  if (!io || notifications.length === 0) return;

  for (const notif of notifications) {
    const formatted = formatNotification(notif);
    io.to(`user:${formatted.recipientId || notif.recipient.toString()}`).emit(
      "notification:new",
      { notification: formatted }
    );
  }
};

export const broadcastNewMessage = (
  ioOrNull,
  { conversationId, message, notifications = [], participantIds = [] }
) => {
  broadcastChatReceive(ioOrNull, { conversationId, message, participantIds });
  broadcastNotifications(ioOrNull, notifications);
};

export const broadcastMessageUpdated = (
  ioOrNull,
  { conversationId, message, participantIds = [], isLastMessage = false }
) => {
  const io = ioOrNull || getIO();
  if (!io) return;

  targetConversationAndParticipants(io, conversationId, participantIds).emit(
    "message:edit",
    {
      conversationId,
      message,
      isLastMessage,
    }
  );
};

export const broadcastMessageDeleted = (
  ioOrNull,
  {
    id,
    conversationId,
    participantIds = [],
    lastMessagePreview = null,
    lastMessageTimestamp = null,
  }
) => {
  const io = ioOrNull || getIO();
  if (!io) return;

  targetConversationAndParticipants(io, conversationId, participantIds).emit(
    "message:delete",
    {
      id,
      conversationId,
      lastMessagePreview,
      lastMessageTimestamp,
    }
  );
};

export const broadcastMessagesDelivered = (
  ioOrNull,
  { conversationId, userId, messageIds = [], participantIds = [] }
) => {
  const io = ioOrNull || getIO();
  if (!io || messageIds.length === 0) return;

  targetConversationAndParticipants(io, conversationId, participantIds).emit(
    "chat:delivered",
    {
      conversationId,
      userId,
      messageIds,
      status: "delivered",
    }
  );
};

export const broadcastMessagesRead = (
  ioOrNull,
  { conversationId, readerId, messageIds = [], participantIds = [] }
) => {
  const io = ioOrNull || getIO();
  if (!io) return;

  targetConversationAndParticipants(io, conversationId, participantIds).emit(
    "chat:read",
    {
      conversationId,
      readerId,
      messageIds,
      status: "read",
    }
  );
};

export const broadcastConversationUpdated = (participantIds = [], conversationId) => {
  const io = getIO();
  if (!io || !participantIds.length) return;

  let emitter = io;
  for (const pid of participantIds) {
    emitter = emitter.to(`user:${pid}`);
  }
  emitter.emit("conversation:updated", { conversationId });
};

export const broadcastConversationRemoved = (
  targetUserIds = [],
  conversationId,
  removedMemberId = null
) => {
  const io = getIO();
  if (!io || !targetUserIds.length) return;

  let emitter = io;
  for (const uid of targetUserIds) {
    emitter = emitter.to(`user:${uid}`);
  }
  emitter.emit("conversation:removed", {
    conversationId,
    ...(removedMemberId && { removedMemberId }),
  });
};
