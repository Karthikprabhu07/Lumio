import {
  getConversationMessages,
  createPersistedMessage,
  updateMessage,
  deleteMessage,
  searchMessagesAcrossConversations,
} from "../services/messageService.js";
import { uploadAttachmentToCloudinary } from "../services/cloudinaryService.js";
import {
  broadcastChatReceive,
  broadcastMessageDeleted,
  broadcastMessageUpdated,
  broadcastNotifications,
} from "../socket/broadcaster.js";

export const getMessages = async (req, res, next) => {
  try {
    const { limit, before, q } = req.query;
    const result = await getConversationMessages(
      req.params.conversationId,
      req.user.id,
      { limit, before, q }
    );
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const sendMessage = async (req, res, next) => {
  try {
    const persisted = await createPersistedMessage(
      req.params.conversationId,
      req.user,
      req.validatedMessage
    );

    broadcastChatReceive(null, {
      conversationId: req.params.conversationId,
      message: persisted.message,
      participantIds: persisted.participantIds,
    });

    res.status(201).json({
      success: true,
      message: persisted.message,
    });

    persisted.runBackgroundPersistence((savedNotifications) => {
      broadcastNotifications(null, savedNotifications);
    });
  } catch (error) {
    next(error);
  }
};

export const sendAttachmentMessage = async (req, res, next) => {
  try {
    const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";
    const replyToId =
      typeof req.body?.replyToId === "string" && req.body.replyToId.trim()
        ? req.body.replyToId.trim()
        : null;

    if (content.length > 4000) {
      return res.status(400).json({
        success: false,
        message: "Caption cannot exceed 4000 characters",
      });
    }

    const attachment = await uploadAttachmentToCloudinary(req.file);

    const persisted = await createPersistedMessage(
      req.params.conversationId,
      req.user,
      {
        content,
        replyToId,
        attachment,
      }
    );

    broadcastChatReceive(null, {
      conversationId: req.params.conversationId,
      message: persisted.message,
      participantIds: persisted.participantIds,
    });

    res.status(201).json({
      success: true,
      message: persisted.message,
    });

    persisted.runBackgroundPersistence((savedNotifications) => {
      broadcastNotifications(null, savedNotifications);
    });
  } catch (error) {
    next(error);
  }
};

export const editMessage = async (req, res, next) => {
  try {
    const result = await updateMessage(
      req.params.messageId,
      req.user.id,
      req.validatedMessage.content
    );

    broadcastMessageUpdated(null, {
      conversationId: result.message.conversationId,
      message: result.message,
      participantIds: result.participantIds,
      isLastMessage: result.isLastMessage,
    });

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};

export const removeMessage = async (req, res, next) => {
  try {
    const result = await deleteMessage(req.params.messageId, req.user.id);

    broadcastMessageDeleted(null, result);

    res.status(200).json({
      success: true,
      id: result.id,
      conversationId: result.conversationId,
    });
  } catch (error) {
    next(error);
  }
};

export const searchMessages = async (req, res, next) => {
  try {
    const q = req.query.q ?? "";
    const limit = req.query.limit;
    const messages = await searchMessagesAcrossConversations(
      req.user.id,
      q,
      limit
    );
    res.status(200).json({
      success: true,
      messages,
    });
  } catch (error) {
    next(error);
  }
};
