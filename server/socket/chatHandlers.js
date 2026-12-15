import { assertConversationMemberLean } from "../services/conversationService.js";
import {
  createPersistedMessage,
  deleteMessage,
  markMessagesDelivered,
  markMessagesRead,
  updateMessage,
} from "../services/messageService.js";
import {
  broadcastChatReceive,
  broadcastMessageDeleted,
  broadcastMessageUpdated,
  broadcastMessagesDelivered,
  broadcastMessagesRead,
  broadcastNotifications,
} from "./broadcaster.js";

export const registerChatHandlers = (io, socket) => {
  const userId = socket.user.id;
  socket.joinedConversations = new Set();

  const ensureAuthorizedRoom = async (conversationId) => {
    if (typeof conversationId !== "string" || !conversationId.trim()) {
      throw new Error("Invalid conversation ID");
    }
    if (socket.joinedConversations.has(conversationId)) {
      return;
    }
    await assertConversationMemberLean(conversationId, userId);
    socket.join(`conv:${conversationId}`);
    socket.joinedConversations.add(conversationId);
  };

  socket.on("chat:join", async ({ conversationId } = {}, ack) => {
    try {
      if (typeof conversationId !== "string" || !conversationId.trim()) {
        throw new Error("conversationId is required");
      }
      await assertConversationMemberLean(conversationId, userId);
      socket.join(`conv:${conversationId}`);
      socket.joinedConversations.add(conversationId);
      ack?.({ ok: true, conversationId });
    } catch (error) {
      ack?.({ ok: false, message: error.message || "Unable to join conversation" });
    }
  });

  socket.on("chat:leave", ({ conversationId } = {}, ack) => {
    if (typeof conversationId === "string" && conversationId.trim()) {
      socket.leave(`conv:${conversationId}`);
      socket.joinedConversations.delete(conversationId);
      socket.to(`conv:${conversationId}`).emit("chat:stopTyping", {
        conversationId,
        userId,
      });
    }
    ack?.({ ok: true });
  });

  socket.on("chat:send", async (payload = {}, ack) => {
    try {
      const {
        conversationId,
        content,
        replyToId = null,
        clientTempId = null,
      } = payload;

      if (typeof conversationId !== "string" || !conversationId.trim()) {
        throw new Error("conversationId is required");
      }
      if (typeof content !== "string" || content.trim().length === 0) {
        throw new Error("Message content cannot be empty");
      }
      if (content.trim().length > 4000) {
        throw new Error("Message cannot exceed 4000 characters");
      }

      const safeClientTempId =
        typeof clientTempId === "string" &&
        clientTempId.trim().length > 0 &&
        clientTempId.trim().length <= 120
          ? clientTempId.trim()
          : null;

      const persisted = await createPersistedMessage(conversationId, socket.user, {
        content: content.trim(),
        replyToId,
        clientTempId: safeClientTempId,
      });

      broadcastChatReceive(io, {
        conversationId,
        message: persisted.message,
        participantIds: persisted.participantIds,
      });

      ack?.({ ok: true, message: persisted.message });

      socket.to(`conv:${conversationId}`).emit("chat:stopTyping", {
        conversationId,
        userId,
      });

      persisted.runBackgroundPersistence((savedNotifications) => {
        broadcastNotifications(io, savedNotifications);
      });
    } catch (error) {
      ack?.({ ok: false, message: error.message || "Failed to send message" });
    }
  });

  socket.on("chat:delivered", async ({ conversationId, messageId, messageIds } = {}, ack) => {
    try {
      if (typeof conversationId !== "string" || !conversationId.trim()) {
        throw new Error("conversationId is required");
      }
      const ids = Array.isArray(messageIds)
        ? messageIds
        : messageId
          ? [messageId]
          : null;

      const result = await markMessagesDelivered(conversationId, userId, ids);
      if (result.messageIds.length > 0) {
        broadcastMessagesDelivered(io, result);
      }
      ack?.({ ok: true, messageIds: result.messageIds });
    } catch (error) {
      ack?.({ ok: false, message: error.message || "Failed to mark delivered" });
    }
  });

  socket.on("chat:read", async ({ conversationId, messageIds } = {}, ack) => {
    try {
      if (typeof conversationId !== "string" || !conversationId.trim()) {
        throw new Error("conversationId is required");
      }
      const result = await markMessagesRead(
        conversationId,
        userId,
        Array.isArray(messageIds) ? messageIds : null
      );
      if (result.messageIds.length > 0) {
        broadcastMessagesRead(io, result);
      }
      ack?.({ ok: true, messageIds: result.messageIds });
    } catch (error) {
      ack?.({ ok: false, message: error.message || "Failed to mark read" });
    }
  });

  socket.on("message:edit", async ({ messageId, content } = {}, ack) => {
    try {
      if (typeof messageId !== "string" || !messageId.trim()) {
        throw new Error("messageId is required");
      }
      if (typeof content !== "string" || content.trim().length === 0) {
        throw new Error("Message content cannot be empty");
      }
      if (content.trim().length > 4000) {
        throw new Error("Message cannot exceed 4000 characters");
      }

      const result = await updateMessage(messageId, userId, content);
      broadcastMessageUpdated(io, {
        conversationId: result.message.conversationId,
        message: result.message,
        participantIds: result.participantIds,
        isLastMessage: result.isLastMessage,
      });

      ack?.({ ok: true, message: result.message });
    } catch (error) {
      ack?.({ ok: false, message: error.message || "Failed to edit message" });
    }
  });

  socket.on("message:delete", async ({ messageId } = {}, ack) => {
    try {
      if (typeof messageId !== "string" || !messageId.trim()) {
        throw new Error("messageId is required");
      }

      const result = await deleteMessage(messageId, userId);
      broadcastMessageDeleted(io, result);
      ack?.({ ok: true, id: result.id, conversationId: result.conversationId });
    } catch (error) {
      ack?.({ ok: false, message: error.message || "Failed to delete message" });
    }
  });

  socket.on("chat:typing", async ({ conversationId } = {}) => {
    try {
      await ensureAuthorizedRoom(conversationId);
      socket.to(`conv:${conversationId}`).emit("chat:typing", {
        conversationId,
        userId,
        name: socket.user.name,
      });
    } catch {
      // Ignore unauthorized or invalid typing events cleanly.
    }
  });

  socket.on("chat:stopTyping", async ({ conversationId } = {}) => {
    try {
      await ensureAuthorizedRoom(conversationId);
      socket.to(`conv:${conversationId}`).emit("chat:stopTyping", {
        conversationId,
        userId,
      });
    } catch {
      // Ignore unauthorized or invalid typing stop events cleanly.
    }
  });
};
