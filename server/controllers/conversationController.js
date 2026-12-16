import {
  listUserConversations,
  getConversationDetails,
  createOrGetPrivateConversation,
  createGroupConversation,
  updateGroupMetadata,
  updateGroupAvatarFile,
  addGroupMembers,
  removeGroupMember,
  setGroupAdminStatus,
  toggleMuteConversation,
} from "../services/conversationService.js";
import { markMessagesRead } from "../services/messageService.js";
import {
  broadcastConversationRemoved,
  broadcastConversationUpdated,
  broadcastMessagesRead,
} from "../socket/broadcaster.js";

const getParticipantIdsFromFormatted = (conv) => {
  if (!conv) return [];
  if (Array.isArray(conv.members)) return conv.members.map((m) => m.id);
  if (Array.isArray(conv.participants)) return conv.participants.map((p) => p.id);
  return [];
};

export const getConversations = async (req, res, next) => {
  try {
    const conversations = await listUserConversations(req.user.id);
    res.status(200).json({
      success: true,
      conversations,
    });
  } catch (error) {
    next(error);
  }
};

export const getConversationById = async (req, res, next) => {
  try {
    const conversation = await getConversationDetails(
      req.params.conversationId,
      req.user.id
    );
    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const createPrivateConversation = async (req, res, next) => {
  try {
    const { conversation, created } = await createOrGetPrivateConversation(
      req.user.id,
      req.validatedRecipientId
    );
    if (created) {
      broadcastConversationUpdated(
        getParticipantIdsFromFormatted(conversation),
        conversation.id
      );
    }
    res.status(created ? 201 : 200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const createGroup = async (req, res, next) => {
  try {
    const conversation = await createGroupConversation(
      req.user.id,
      req.validatedGroup
    );
    broadcastConversationUpdated(
      getParticipantIdsFromFormatted(conversation),
      conversation.id
    );
    res.status(201).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const updateGroup = async (req, res, next) => {
  try {
    const conversation = await updateGroupMetadata(
      req.params.conversationId,
      req.user.id,
      req.validatedGroupUpdate
    );
    broadcastConversationUpdated(
      getParticipantIdsFromFormatted(conversation),
      conversation.id
    );
    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const uploadGroupAvatar = async (req, res, next) => {
  try {
    const conversation = await updateGroupAvatarFile(
      req.params.conversationId,
      req.user.id,
      req.file
    );
    broadcastConversationUpdated(
      getParticipantIdsFromFormatted(conversation),
      conversation.id
    );
    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const addMembers = async (req, res, next) => {
  try {
    const conversation = await addGroupMembers(
      req.params.conversationId,
      req.user.id,
      req.validatedMemberIds
    );
    broadcastConversationUpdated(
      getParticipantIdsFromFormatted(conversation),
      conversation.id
    );
    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const removeMember = async (req, res, next) => {
  try {
    const targetMemberId = req.params.memberId || req.body?.memberId || "";
    const result = await removeGroupMember(
      req.params.conversationId,
      req.user.id,
      targetMemberId
    );
    const remainingIds = getParticipantIdsFromFormatted(result.conversation);
    if (remainingIds.length > 0) {
      broadcastConversationUpdated(remainingIds, req.params.conversationId);
    }
    broadcastConversationRemoved(
      [String(targetMemberId)],
      req.params.conversationId,
      String(targetMemberId)
    );
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const leaveGroup = async (req, res, next) => {
  try {
    const result = await removeGroupMember(
      req.params.conversationId,
      req.user.id,
      req.user.id
    );
    if (Array.isArray(result.remainingParticipantIds) && result.remainingParticipantIds.length > 0) {
      broadcastConversationUpdated(result.remainingParticipantIds, req.params.conversationId);
    }
    res.status(200).json({
      success: true,
      deleted: result.deleted,
      left: result.left,
      conversationId: result.conversationId,
    });
  } catch (error) {
    next(error);
  }
};

export const updateMemberAdmin = async (req, res, next) => {
  try {
    const conversation = await setGroupAdminStatus(
      req.params.conversationId,
      req.user.id,
      req.params.memberId,
      req.validatedMakeAdmin
    );
    broadcastConversationUpdated(
      getParticipantIdsFromFormatted(conversation),
      conversation.id
    );
    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleMute = async (req, res, next) => {
  try {
    const conversation = await toggleMuteConversation(
      req.params.conversationId,
      req.user.id
    );
    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const markConversationRead = async (req, res, next) => {
  try {
    const result = await markMessagesRead(
      req.params.conversationId,
      req.user.id
    );
    if (result.messageIds.length > 0) {
      broadcastMessagesRead(null, result);
    }
    res.status(200).json({
      success: true,
      conversationId: result.conversationId,
      unread: 0,
      messageIds: result.messageIds,
    });
  } catch (error) {
    next(error);
  }
};
