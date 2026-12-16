import { apiRequest } from "./api";

export const searchUsersRequest = (query = "", limit = 20) => {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (limit) params.set("limit", String(limit));
  return apiRequest(`/users/search?${params.toString()}`);
};

export const connectByCodeRequest = (code) =>
  apiRequest("/users/connect-by-code", {
    method: "POST",
    body: JSON.stringify({ code }),
  });

export const regenerateConnectCodeRequest = () =>
  apiRequest("/users/regenerate-code", {
    method: "POST",
  });

export const savePublicKeyRequest = (publicKey) =>
  apiRequest("/users/public-key", {
    method: "PUT",
    body: JSON.stringify({ publicKey }),
  });

export const getConversationsRequest = () => apiRequest("/conversations");

export const getConversationDetailsRequest = (conversationId) =>
  apiRequest(`/conversations/${conversationId}`);

export const startPrivateChatRequest = (recipientId) =>
  apiRequest("/conversations/private", {
    method: "POST",
    body: JSON.stringify({ recipientId }),
  });

export const createGroupChatRequest = ({ name, description = "", memberIds = [] }) =>
  apiRequest("/conversations/group", {
    method: "POST",
    body: JSON.stringify({ name, description, memberIds }),
  });

export const updateGroupRequest = (conversationId, payload) =>
  apiRequest(`/conversations/${conversationId}/group`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });

export const uploadGroupAvatarRequest = (conversationId, file) => {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest(`/conversations/${conversationId}/avatar`, {
    method: "POST",
    body: formData,
  });
};

export const addGroupMembersRequest = (conversationId, memberIds) =>
  apiRequest(`/conversations/${conversationId}/members`, {
    method: "POST",
    body: JSON.stringify({ memberIds }),
  });

export const removeGroupMemberRequest = (conversationId, memberId) =>
  apiRequest(`/conversations/${conversationId}/members/${memberId}`, {
    method: "DELETE",
  });

export const leaveGroupRequest = (conversationId) =>
  apiRequest(`/conversations/${conversationId}/leave`, {
    method: "POST",
  });

export const updateGroupAdminRequest = (conversationId, memberId, isAdmin) =>
  apiRequest(`/conversations/${conversationId}/admins/${memberId}`, {
    method: "PATCH",
    body: JSON.stringify({ isAdmin }),
  });

export const toggleMuteConversationRequest = (conversationId) =>
  apiRequest(`/conversations/${conversationId}/mute`, {
    method: "PATCH",
  });

export const markConversationReadRequest = (conversationId) =>
  apiRequest(`/conversations/${conversationId}/read`, {
    method: "POST",
  });

export const getMessagesRequest = (conversationId, { limit = 50, before, q } = {}) => {
  const params = new URLSearchParams();
  if (limit) params.set("limit", String(limit));
  if (before) params.set("before", before);
  if (q) params.set("q", q);
  return apiRequest(`/messages/${conversationId}?${params.toString()}`);
};

export const sendMessageRequest = (
  conversationId,
  { content, replyToId = null, clientTempId = null, isEncrypted = false, iv = null },
  options = {}
) =>
  apiRequest(`/messages/${conversationId}`, {
    method: "POST",
    body: JSON.stringify({
      content,
      replyToId,
      ...(clientTempId && { clientTempId }),
      ...(isEncrypted && { isEncrypted: true, iv }),
    }),
    ...options,
  });

export const uploadAttachmentRequest = (
  conversationId,
  { file, content = "", replyToId = null }
) => {
  const formData = new FormData();
  formData.append("file", file);
  if (content) formData.append("content", content);
  if (replyToId) formData.append("replyToId", replyToId);

  return apiRequest(`/messages/${conversationId}/upload`, {
    method: "POST",
    body: formData,
  });
};

export const editMessageRequest = (messageId, payload) => {
  const body =
    typeof payload === "string"
      ? { content: payload }
      : {
          content: payload.content,
          ...(payload.isEncrypted && { isEncrypted: true, iv: payload.iv }),
        };

  return apiRequest(`/messages/${messageId}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
};

export const deleteMessageRequest = (messageId) =>
  apiRequest(`/messages/${messageId}`, {
    method: "DELETE",
  });

export const searchMessagesRequest = (query = "", limit = 20) => {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (limit) params.set("limit", String(limit));
  return apiRequest(`/messages/search?${params.toString()}`);
};

export const getNotificationsRequest = (limit = 30) =>
  apiRequest(`/notifications?limit=${limit}`);

export const markAllNotificationsReadRequest = () =>
  apiRequest("/notifications/read-all", {
    method: "PATCH",
  });
