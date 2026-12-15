import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import TopCommandBar from "./components/TopCommandBar";
import MobileBottomNav from "./components/MobileBottomNav";
import ConversationSidebar from "./components/ConversationSidebar";
import ChatWindow from "./components/ChatWindow";
import InfoPanel from "./components/InfoPanel";
import SearchModal from "./components/SearchModal";
import NewConversationModal from "./components/NewConversationModal";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicOnlyRoute from "./components/PublicOnlyRoute";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import SettingsPage from "./pages/SettingsPage";
import { useAuth } from "./context/AuthContext";
import { useSocket } from "./context/SocketContext";
import { ThemeProvider } from "./context/ThemeContext";
import {
  addGroupMembersRequest,
  createGroupChatRequest,
  deleteMessageRequest,
  editMessageRequest,
  getConversationDetailsRequest,
  getConversationsRequest,
  getMessagesRequest,
  getNotificationsRequest,
  leaveGroupRequest,
  markConversationReadRequest,
  removeGroupMemberRequest,
  sendMessageRequest,
  startPrivateChatRequest,
  toggleMuteConversationRequest,
  updateGroupAdminRequest,
  uploadAttachmentRequest,
} from "./services/chatService";

const OPTIMISTIC_SEND_TIMEOUT_MS = 10000;

function sanitizeReplyPreview(replyingTo) {
  if (!replyingTo) return null;
  return {
    id: replyingTo.id,
    senderId: replyingTo.senderId,
    senderName: replyingTo.senderName,
    content:
      replyingTo.content ||
      (replyingTo.attachment?.name ? `Attachment: ${replyingTo.attachment.name}` : ""),
  };
}

function reconcileIncomingMessage(list = [], incoming) {
  if (!incoming) return list;
  if (list.some((m) => m.id === incoming.id)) {
    return list;
  }

  if (incoming.clientTempId) {
    const tempIdx = list.findIndex(
      (m) =>
        m.clientTempId === incoming.clientTempId || m.id === incoming.clientTempId
    );
    if (tempIdx !== -1) {
      const next = list.slice();
      next[tempIdx] = incoming;
      return next;
    }
  }

  return [...list, incoming];
}

function DashboardWorkspace({ initialTab = "inbox" }) {
  const { user, logout } = useAuth();
  const {
    socket,
    isConnected,
    onlineUserIds,
    hasPresenceSnapshot,
    joinRoom,
    leaveRoom,
    emitTyping,
    emitStopTyping,
    emitDelivered,
    emitRead,
    sendMessageSocket,
    editMessageSocket,
    deleteMessageSocket,
  } = useSocket();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [sidebarFilter, setSidebarFilter] = useState("all");
  const [conversations, setConversations] = useState([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [messagesMap, setMessagesMap] = useState({});
  const [hasMoreMap, setHasMoreMap] = useState({});
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [unreadAlerts, setUnreadAlerts] = useState(0);
  const [typingMap, setTypingMap] = useState({});
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [infoOpen, setInfoOpen] = useState(true);
  const [inviteOpenSignal, setInviteOpenSignal] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newChatInitialTab, setNewChatInitialTab] = useState("direct");
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);

  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;

  const typingTimersRef = useRef(new Map());
  const pendingSendTimersRef = useRef(new Map());

  const isConnectedRef = useRef(isConnected);
  isConnectedRef.current = isConnected;

  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const upsertConversation = useCallback((updatedConv, moveToTop = false) => {
    if (!updatedConv) return;
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === updatedConv.id);
      if (!exists) {
        return [updatedConv, ...prev];
      }
      if (!moveToTop) {
        return prev.map((c) => (c.id === updatedConv.id ? updatedConv : c));
      }
      return [updatedConv, ...prev.filter((c) => c.id !== updatedConv.id)];
    });
  }, []);

  const clearPendingSend = useCallback((clientTempId, { abort = false } = {}) => {
    if (!clientTempId) return;
    const entry = pendingSendTimersRef.current.get(clientTempId);
    if (!entry) return;
    clearTimeout(entry.timerId);
    if (abort && entry.abortController) {
      entry.abortController.abort();
    }
    pendingSendTimersRef.current.delete(clientTempId);
  }, []);

  const markOptimisticFailed = useCallback(
    (conversationId, clientTempId) => {
      if (!conversationId || !clientTempId) return;
      clearPendingSend(clientTempId, { abort: true });

      setMessagesMap((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        let changed = false;
        const nextList = list.map((m) => {
          if (
            (m.clientTempId === clientTempId || m.id === clientTempId) &&
            m.status === "sending"
          ) {
            changed = true;
            return { ...m, status: "failed" };
          }
          return m;
        });
        return changed ? { ...prev, [conversationId]: nextList } : prev;
      });
    },
    [clearPendingSend]
  );

  const dispatchOptimisticTextSend = useCallback(
    async ({ conversationId, content, replyToId, clientTempId }) => {
      clearPendingSend(clientTempId, { abort: true });

      const abortController =
        typeof AbortController !== "undefined" ? new AbortController() : null;
      let timedOut = false;

      const timerId = setTimeout(() => {
        timedOut = true;
        markOptimisticFailed(conversationId, clientTempId);
      }, OPTIMISTIC_SEND_TIMEOUT_MS);

      pendingSendTimersRef.current.set(clientTempId, {
        timerId,
        abortController,
      });

      let sentMessage = null;
      try {
        if (isConnectedRef.current) {
          try {
            sentMessage = await sendMessageSocket({
              conversationId,
              content,
              replyToId,
              clientTempId,
            });
          } catch (socketErr) {
            if (!pendingSendTimersRef.current.has(clientTempId)) {
              return;
            }
            if (
              !timedOut &&
              (!isConnectedRef.current || socketErr?.message === "Socket not connected")
            ) {
              const data = await sendMessageRequest(
                conversationId,
                { content, replyToId, clientTempId },
                abortController ? { signal: abortController.signal } : {}
              );
              sentMessage = data.message;
            } else {
              throw socketErr;
            }
          }
        } else {
          const data = await sendMessageRequest(
            conversationId,
            { content, replyToId, clientTempId },
            abortController ? { signal: abortController.signal } : {}
          );
          sentMessage = data.message;
        }
      } catch {
        if (!timedOut && pendingSendTimersRef.current.has(clientTempId)) {
          markOptimisticFailed(conversationId, clientTempId);
        }
        return;
      }

      if (timedOut) return;
      clearPendingSend(clientTempId);

      if (sentMessage) {
        const reconciledMessage =
          sentMessage.clientTempId || !clientTempId
            ? sentMessage
            : { ...sentMessage, clientTempId };

        setMessagesMap((prev) => {
          const existing = prev[conversationId];
          if (!existing && conversationId !== selectedIdRef.current) {
            return prev;
          }
          const list = existing || [];
          const nextList = reconcileIncomingMessage(list, reconciledMessage);
          if (nextList === list) return prev;
          return {
            ...prev,
            [conversationId]: nextList,
          };
        });

        const conv = conversationsRef.current.find((c) => c.id === conversationId);
        if (conv) {
          const summary =
            reconciledMessage.content ||
            (reconciledMessage.attachment?.name
              ? `Shared ${reconciledMessage.attachment.name}`
              : "");
          const senderFirst = (userRef.current?.name || "You").split(" ")[0];
          const preview =
            conv.type === "group" ? `${senderFirst}: ${summary}` : summary;
          upsertConversation(
            {
              ...conv,
              lastMessage: preview,
              timestamp: reconciledMessage.timestamp,
              unread: 0,
            },
            false
          );
        }
      }
    },
    [clearPendingSend, markOptimisticFailed, sendMessageSocket, upsertConversation]
  );

  const clearUserTyping = useCallback((conversationId, typerId) => {
    const key = `${conversationId}:${typerId}`;
    const existingTimer = typingTimersRef.current.get(key);
    if (existingTimer) {
      clearTimeout(existingTimer);
      typingTimersRef.current.delete(key);
    }

    setTypingMap((prev) => {
      const convTypers = prev[conversationId];
      if (!convTypers || !convTypers[typerId]) return prev;
      const nextConv = { ...convTypers };
      delete nextConv[typerId];
      const next = { ...prev };
      if (Object.keys(nextConv).length === 0) {
        delete next[conversationId];
      } else {
        next[conversationId] = nextConv;
      }
      return next;
    });
  }, []);

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true);
    try {
      const [convData, notifData] = await Promise.all([
        getConversationsRequest(),
        getNotificationsRequest(20).catch(() => ({ unreadCount: 0 })),
      ]);
      const list = convData.conversations || [];
      setConversations(list);
      setUnreadAlerts(notifData.unreadCount || 0);
      setSelectedId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    if (user?.id) {
      loadConversations();
    }
  }, [user?.id, loadConversations]);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;

    const loadHistory = async () => {
      setLoadingMessages(true);
      try {
        const data = await getMessagesRequest(selectedId, { limit: 50 });
        if (!active) return;
        setMessagesMap((prev) => ({
          ...prev,
          [selectedId]: data.messages || [],
        }));
        setHasMoreMap((prev) => ({
          ...prev,
          [selectedId]: Boolean(data.hasMore),
        }));
        setConversations((prev) =>
          prev.map((c) => (c.id === selectedId ? { ...c, unread: 0 } : c))
        );

        if (isConnected && document.visibilityState === "visible") {
          emitRead(selectedId);
        } else {
          markConversationReadRequest(selectedId).catch(() => {});
        }
      } finally {
        if (active) setLoadingMessages(false);
      }
    };

    loadHistory();
    return () => {
      active = false;
    };
  }, [selectedId, isConnected, emitRead]);

  useEffect(() => {
    if (!isConnected || !selectedId) return;
    joinRoom(selectedId);

    const handleMarkVisibleRead = () => {
      if (
        document.visibilityState === "visible" &&
        activeTabRef.current !== "settings" &&
        selectedIdRef.current === selectedId
      ) {
        emitRead(selectedId);
      }
    };

    window.addEventListener("focus", handleMarkVisibleRead);
    document.addEventListener("visibilitychange", handleMarkVisibleRead);

    return () => {
      window.removeEventListener("focus", handleMarkVisibleRead);
      document.removeEventListener("visibilitychange", handleMarkVisibleRead);
      leaveRoom(selectedId);
    };
  }, [isConnected, selectedId, joinRoom, leaveRoom, emitRead]);

  useEffect(() => {
    if (!socket || !user?.id) return;

    const handleReceive = async ({ conversationId, message } = {}) => {
      if (!conversationId || !message) return;

      clearUserTyping(conversationId, message.senderId);
      if (message.clientTempId) {
        clearPendingSend(message.clientTempId);
      }

      setMessagesMap((prev) => {
        const existing = prev[conversationId];
        if (!existing && conversationId !== selectedIdRef.current) {
          return prev;
        }
        const list = existing || [];
        const nextList = reconcileIncomingMessage(list, message);
        if (nextList === list) {
          return prev;
        }
        return {
          ...prev,
          [conversationId]: nextList,
        };
      });

      const isOwnMessage = message.senderId === user.id;
      const isCurrentlyOpen =
        conversationId === selectedIdRef.current &&
        activeTabRef.current !== "settings" &&
        document.visibilityState === "visible";

      if (!isOwnMessage) {
        emitDelivered(conversationId, [message.id]);
        if (isCurrentlyOpen) {
          emitRead(conversationId, [message.id]);
        }
      }

      const knownConv = conversationsRef.current.find((c) => c.id === conversationId);
      if (knownConv) {
        const textSummary =
          message.content ||
          (message.attachment?.name ? `Shared ${message.attachment.name}` : "");
        const preview =
          knownConv.type === "group"
            ? `${message.senderName.split(" ")[0]}: ${textSummary}`
            : textSummary;

        upsertConversation(
          {
            ...knownConv,
            lastMessage: preview,
            timestamp: message.timestamp,
            unread:
              isCurrentlyOpen || isOwnMessage ? 0 : (knownConv.unread || 0) + 1,
          },
          true
        );

        if (message.attachment) {
          getConversationDetailsRequest(conversationId)
            .then((d) => d.conversation && upsertConversation(d.conversation))
            .catch(() => {});
        }
      } else {
        try {
          const data = await getConversationDetailsRequest(conversationId);
          if (data.conversation) {
            upsertConversation(data.conversation, true);
          }
        } catch {
          // Ignore if user no longer has access
        }
      }
    };

    const handleDelivered = ({ conversationId, userId: recipientId, messageIds = [] } = {}) => {
      if (!conversationId || !recipientId || recipientId === user.id) return;
      const idSet = new Set(messageIds);

      setMessagesMap((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        let changed = false;
        const nextList = list.map((m) => {
          if (
            m.senderId === user.id &&
            m.status === "sent" &&
            (idSet.size === 0 || idSet.has(m.id))
          ) {
            changed = true;
            return { ...m, status: "delivered" };
          }
          return m;
        });
        return changed ? { ...prev, [conversationId]: nextList } : prev;
      });
    };

    const handleRead = ({ conversationId, readerId, messageIds = [] } = {}) => {
      if (!conversationId || !readerId || readerId === user.id) return;
      const idSet = new Set(messageIds);

      setMessagesMap((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        let changed = false;
        const nextList = list.map((m) => {
          if (
            m.senderId === user.id &&
            m.status !== "read" &&
            (idSet.size === 0 || idSet.has(m.id))
          ) {
            changed = true;
            return { ...m, status: "read" };
          }
          return m;
        });
        return changed ? { ...prev, [conversationId]: nextList } : prev;
      });
    };

    const handleMessageEdit = ({ conversationId, message, isLastMessage } = {}) => {
      if (!conversationId || !message) return;
      setMessagesMap((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [conversationId]: list.map((m) => (m.id === message.id ? message : m)),
        };
      });

      if (isLastMessage) {
        const known = conversationsRef.current.find((c) => c.id === conversationId);
        if (known) {
          const preview =
            known.type === "group"
              ? `${message.senderName.split(" ")[0]}: ${message.content}`
              : message.content;
          upsertConversation({ ...known, lastMessage: preview });
        }
      }
    };

    const handleMessageDelete = ({
      id,
      conversationId,
      lastMessagePreview,
      lastMessageTimestamp,
    } = {}) => {
      if (!id || !conversationId) return;
      setMessagesMap((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [conversationId]: list
            .filter((m) => m.id !== id)
            .map((m) =>
              m.replyTo?.id === id
                ? { ...m, replyTo: { ...m.replyTo, content: "Message deleted" } }
                : m
            ),
        };
      });

      if (lastMessagePreview !== null && lastMessagePreview !== undefined) {
        const known = conversationsRef.current.find((c) => c.id === conversationId);
        if (known) {
          upsertConversation({
            ...known,
            lastMessage: lastMessagePreview,
            ...(lastMessageTimestamp && { timestamp: lastMessageTimestamp }),
          });
        }
      }
    };

    const handleTyping = ({ conversationId, userId: typerId, name } = {}) => {
      if (!conversationId || !typerId || typerId === user.id) return;

      setTypingMap((prev) => ({
        ...prev,
        [conversationId]: {
          ...(prev[conversationId] || {}),
          [typerId]: name || "Someone",
        },
      }));

      const timerKey = `${conversationId}:${typerId}`;
      const prevTimer = typingTimersRef.current.get(timerKey);
      if (prevTimer) clearTimeout(prevTimer);

      const timer = setTimeout(() => {
        clearUserTyping(conversationId, typerId);
      }, 4000);
      typingTimersRef.current.set(timerKey, timer);
    };

    const handleStopTyping = ({ conversationId, userId: typerId } = {}) => {
      if (!conversationId || !typerId) return;
      clearUserTyping(conversationId, typerId);
    };

    const handleNotificationNew = ({ notification } = {}) => {
      if (!notification) return;
      if (
        notification.conversationId !== selectedIdRef.current ||
        activeTabRef.current === "settings" ||
        document.visibilityState !== "visible"
      ) {
        setUnreadAlerts((prev) => prev + 1);
      }
    };

    const handleConversationUpdated = async ({ conversationId } = {}) => {
      if (!conversationId) return;
      try {
        const data = await getConversationDetailsRequest(conversationId);
        if (data.conversation) {
          upsertConversation(data.conversation);
        }
      } catch (err) {
        if (err.status === 403 || err.status === 404) {
          setConversations((prev) => {
            const next = prev.filter((c) => c.id !== conversationId);
            setSelectedId((curr) =>
              curr === conversationId ? next[0]?.id || null : curr
            );
            return next;
          });
        }
      }
    };

    socket.on("chat:receive", handleReceive);
    socket.on("chat:delivered", handleDelivered);
    socket.on("chat:read", handleRead);
    socket.on("message:edit", handleMessageEdit);
    socket.on("message:delete", handleMessageDelete);
    socket.on("chat:typing", handleTyping);
    socket.on("chat:stopTyping", handleStopTyping);
    socket.on("notification:new", handleNotificationNew);
    socket.on("conversation:updated", handleConversationUpdated);

    return () => {
      socket.off("chat:receive", handleReceive);
      socket.off("chat:delivered", handleDelivered);
      socket.off("chat:read", handleRead);
      socket.off("message:edit", handleMessageEdit);
      socket.off("message:delete", handleMessageDelete);
      socket.off("chat:typing", handleTyping);
      socket.off("chat:stopTyping", handleStopTyping);
      socket.off("notification:new", handleNotificationNew);
      socket.off("conversation:updated", handleConversationUpdated);
    };
  }, [
    socket,
    user?.id,
    upsertConversation,
    clearUserTyping,
    clearPendingSend,
    emitDelivered,
    emitRead,
  ]);

  useEffect(() => {
    const timersMap = typingTimersRef.current;
    const sendTimers = pendingSendTimersRef.current;
    return () => {
      for (const timer of timersMap.values()) {
        clearTimeout(timer);
      }
      timersMap.clear();
      for (const entry of sendTimers.values()) {
        clearTimeout(entry.timerId);
        if (entry.abortController) entry.abortController.abort();
      }
      sendTimers.clear();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const conversationsWithLiveState = useMemo(
    () =>
      conversations.map((conv) => {
        const typersObj = typingMap[conv.id] || {};
        const typerNames = Object.entries(typersObj)
          .filter(([typerId]) => typerId !== user?.id)
          .map(([, name]) => name);

        const typing = typerNames.length > 0;
        const typingText =
          typerNames.length === 1
            ? `${typerNames[0].split(" ")[0]} is typing...`
            : typerNames.length > 1
              ? `${typerNames.map((n) => n.split(" ")[0]).join(", ")} are typing...`
              : "";

        if (conv.type === "private") {
          const online = hasPresenceSnapshot
            ? Boolean(conv.otherUserId && onlineUserIds.has(conv.otherUserId))
            : Boolean(conv.online);
          return {
            ...conv,
            online,
            typing,
            typingText,
          };
        }

        const members = (conv.members || []).map((m) => ({
          ...m,
          online: hasPresenceSnapshot ? onlineUserIds.has(m.id) : Boolean(m.online),
        }));
        const onlineCount = members.filter((m) => m.online).length;

        return {
          ...conv,
          members,
          online: onlineCount > 0,
          handle: `${members.length} ${members.length === 1 ? "MEMBER" : "MEMBERS"} • ${onlineCount} ONLINE`,
          typing,
          typingText,
        };
      }),
    [conversations, typingMap, user?.id, hasPresenceSnapshot, onlineUserIds]
  );

  const selectedConversation = useMemo(
    () => conversationsWithLiveState.find((c) => c.id === selectedId) || null,
    [conversationsWithLiveState, selectedId]
  );
  const activeMessages = messagesMap[selectedId] || [];

  const liveUser = useMemo(() => {
    if (!user) return null;
    if (isConnected && user.presence !== "away") {
      return { ...user, presence: "online" };
    }
    return user;
  }, [user, isConnected]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setMobileShowChat(false);
    if (tab === "groups") setSidebarFilter("groups");
    if (tab === "inbox") setSidebarFilter("all");
    if (tab === "settings") {
      navigate("/settings");
    } else {
      navigate("/dashboard");
    }
  };

  const handleSelectConversation = async (id) => {
    setSelectedId(id);
    setActiveTab("inbox");
    navigate("/dashboard");
    setMobileShowChat(true);
    setReplyingTo(null);
    setEditingMessage(null);
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c))
    );
    if (isConnected) {
      emitRead(id);
    }
    markConversationReadRequest(id)
      .then(() => getNotificationsRequest(20))
      .then((notifData) => {
        if (typeof notifData?.unreadCount === "number") {
          setUnreadAlerts(notifData.unreadCount);
        }
      })
      .catch(() => {});
  };

  const handleComposerTyping = useCallback(() => {
    if (selectedId) emitTyping(selectedId);
  }, [selectedId, emitTyping]);

  const handleComposerStopTyping = useCallback(() => {
    if (selectedId) emitStopTyping(selectedId);
  }, [selectedId, emitStopTyping]);

  const handleStartPrivateChat = async (recipientId) => {
    const data = await startPrivateChatRequest(recipientId);
    if (data.conversation) {
      upsertConversation(data.conversation, true);
      setSelectedId(data.conversation.id);
      setActiveTab("inbox");
      navigate("/dashboard");
      setMobileShowChat(true);
    }
  };

  const handleCreateGroup = async (payload) => {
    const data = await createGroupChatRequest(payload);
    if (data.conversation) {
      upsertConversation(data.conversation, true);
      setSelectedId(data.conversation.id);
      setActiveTab("inbox");
      setSidebarFilter("all");
      navigate("/dashboard");
      setMobileShowChat(true);
    }
  };

  const handleLoadOlderMessages = async () => {
    if (!selectedId || activeMessages.length === 0) return;
    const oldest = activeMessages[0];
    const data = await getMessagesRequest(selectedId, {
      limit: 50,
      before: oldest.createdAt || oldest.id,
    });
    setMessagesMap((prev) => ({
      ...prev,
      [selectedId]: [...(data.messages || []), ...(prev[selectedId] || [])],
    }));
    setHasMoreMap((prev) => ({
      ...prev,
      [selectedId]: Boolean(data.hasMore),
    }));
  };

  const handleSendMessage = async ({ text, file = null }) => {
    if (!selectedId) return;

    if (editingMessage) {
      let editedMsg = null;
      if (isConnected) {
        try {
          editedMsg = await editMessageSocket({
            messageId: editingMessage.id,
            content: text,
          });
        } catch {
          const data = await editMessageRequest(editingMessage.id, text);
          editedMsg = data.message;
        }
      } else {
        const data = await editMessageRequest(editingMessage.id, text);
        editedMsg = data.message;
      }

      if (editedMsg) {
        setMessagesMap((prev) => ({
          ...prev,
          [selectedId]: (prev[selectedId] || []).map((m) =>
            m.id === editingMessage.id ? editedMsg : m
          ),
        }));
      }
      setEditingMessage(null);
      return;
    }

    const targetConversationId = selectedId;
    const replyToId = replyingTo?.id || null;

    if (file) {
      const data = await uploadAttachmentRequest(targetConversationId, {
        file,
        content: text,
        replyToId,
      });
      const sentMessage = data.message;
      getConversationDetailsRequest(targetConversationId)
        .then((d) => d.conversation && upsertConversation(d.conversation))
        .catch(() => {});

      if (sentMessage) {
        setMessagesMap((prev) => {
          const list = prev[targetConversationId] || [];
          const nextList = reconcileIncomingMessage(list, sentMessage);
          if (nextList === list) return prev;
          return {
            ...prev,
            [targetConversationId]: nextList,
          };
        });

        const conv = conversationsRef.current.find((c) => c.id === targetConversationId);
        if (conv) {
          const summary =
            sentMessage.content ||
            (sentMessage.attachment?.name ? `Shared ${sentMessage.attachment.name}` : "");
          const preview =
            conv.type === "group"
              ? `${user.name.split(" ")[0]}: ${summary}`
              : summary;
          upsertConversation(
            {
              ...conv,
              lastMessage: preview,
              timestamp: sentMessage.timestamp,
              unread: 0,
            },
            true
          );
        }
      }
      setReplyingTo(null);
      return;
    }

    const clientTempId = `temp-${Date.now()}-${Math.random()}`;
    const timestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const optimisticMessage = {
      id: clientTempId,
      clientTempId,
      conversationId: targetConversationId,
      senderId: user.id,
      senderName: user.name,
      senderAvatar: user.avatar || "",
      content: text,
      timestamp,
      status: "sending",
      edited: false,
      replyTo: sanitizeReplyPreview(replyingTo),
      attachment: null,
      _retryPayload: {
        conversationId: targetConversationId,
        content: text,
        replyToId,
      },
    };

    setReplyingTo(null);
    setMessagesMap((prev) => ({
      ...prev,
      [targetConversationId]: [...(prev[targetConversationId] || []), optimisticMessage],
    }));

    const conv = conversationsRef.current.find((c) => c.id === targetConversationId);
    if (conv) {
      const preview =
        conv.type === "group" ? `${user.name.split(" ")[0]}: ${text}` : text;
      upsertConversation(
        {
          ...conv,
          lastMessage: preview,
          timestamp,
          unread: 0,
        },
        true
      );
    }

    void dispatchOptimisticTextSend({
      conversationId: targetConversationId,
      content: text,
      replyToId,
      clientTempId,
    });
  };

  const handleRetryMessage = useCallback(
    (failedMsg) => {
      if (!failedMsg) return;
      const retryPayload = failedMsg._retryPayload;
      const conversationId =
        retryPayload?.conversationId ||
        failedMsg.conversationId ||
        selectedIdRef.current;
      const clientTempId = failedMsg.clientTempId || failedMsg.id;
      const content = retryPayload?.content ?? failedMsg.content;
      const replyToId = retryPayload?.replyToId ?? failedMsg.replyTo?.id ?? null;

      if (!conversationId || !clientTempId || !content) return;

      setMessagesMap((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [conversationId]: list.map((m) =>
            m.clientTempId === clientTempId || m.id === clientTempId
              ? { ...m, status: "sending" }
              : m
          ),
        };
      });

      void dispatchOptimisticTextSend({
        conversationId,
        content,
        replyToId,
        clientTempId,
      });
    },
    [dispatchOptimisticTextSend]
  );

  const handleDeleteMessage = async (messageId) => {
    if (!selectedId) return;
    if (typeof messageId === "string" && messageId.startsWith("temp-")) {
      clearPendingSend(messageId, { abort: true });
      setMessagesMap((prev) => ({
        ...prev,
        [selectedId]: (prev[selectedId] || []).filter(
          (m) => m.id !== messageId && m.clientTempId !== messageId
        ),
      }));
      return;
    }

    if (isConnected) {
      try {
        await deleteMessageSocket({ messageId });
      } catch {
        await deleteMessageRequest(messageId);
      }
    } else {
      await deleteMessageRequest(messageId);
    }

    setMessagesMap((prev) => ({
      ...prev,
      [selectedId]: (prev[selectedId] || [])
        .filter((m) => m.id !== messageId)
        .map((m) =>
          m.replyTo?.id === messageId
            ? { ...m, replyTo: { ...m.replyTo, content: "Message deleted" } }
            : m
        ),
    }));
    loadConversations().catch(() => {});
  };

  const handleAddMembers = async (conversationId, memberIds) => {
    const data = await addGroupMembersRequest(conversationId, memberIds);
    upsertConversation(data.conversation);
  };

  const handleRemoveMember = async (conversationId, memberId) => {
    const data = await removeGroupMemberRequest(conversationId, memberId);
    if (data.conversation) {
      upsertConversation(data.conversation);
    }
  };

  const handleToggleAdmin = async (conversationId, memberId, isAdmin) => {
    const data = await updateGroupAdminRequest(conversationId, memberId, isAdmin);
    upsertConversation(data.conversation);
  };

  const handleLeaveGroup = async (conversationId) => {
    await leaveGroupRequest(conversationId);
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== conversationId);
      setSelectedId((curr) => (curr === conversationId ? next[0]?.id || null : curr));
      return next;
    });
    setMobileShowChat(false);
  };

  const handleToggleMute = async (conversationId) => {
    const data = await toggleMuteConversationRequest(conversationId);
    upsertConversation(data.conversation);
  };

  const handleLogout = async () => {
    await logout();
    navigate("/auth", { replace: true });
  };

  const unreadTotal = conversationsWithLiveState.filter((c) => c.unread > 0).length;

  return (
    <div className="h-[100dvh] w-full overflow-hidden flex flex-col bg-[var(--canvas)] text-[var(--ink)] transition-colors duration-200">
      <TopCommandBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenSearch={() => setSearchOpen(true)}
        onLogout={handleLogout}
        unreadAlerts={unreadAlerts}
        currentUser={liveUser}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {activeTab === "settings" ? (
          <SettingsPage currentUser={liveUser} />
        ) : (
          <>
            <div
              className={`${
                mobileShowChat ? "hidden md:flex" : "flex"
              } w-full md:w-[300px] lg:w-[310px] md:shrink-0 md:border-r md:border-[var(--border)] h-full`}
            >
              <ConversationSidebar
                conversations={conversationsWithLiveState}
                selectedId={selectedId}
                filter={sidebarFilter}
                isLoading={loadingConversations}
                onFilterChange={setSidebarFilter}
                onSelectConversation={handleSelectConversation}
                onNewChat={() => {
                  setNewChatInitialTab(activeTab === "groups" ? "group" : "direct");
                  setNewChatOpen(true);
                }}
                onOpenSearch={() => setSearchOpen(true)}
              />
            </div>

            <div className={`${mobileShowChat ? "flex" : "hidden md:flex"} flex-1 min-w-0 h-full`}>
              <ChatWindow
                conversation={selectedConversation}
                messages={activeMessages}
                currentUserId={user?.id}
                isLoadingMessages={loadingMessages}
                hasMore={Boolean(hasMoreMap[selectedId])}
                replyingTo={replyingTo}
                editingMessage={editingMessage}
                onReply={(msg) => {
                  setEditingMessage(null);
                  setReplyingTo(msg);
                }}
                onEdit={(msg) => {
                  setReplyingTo(null);
                  setEditingMessage(msg);
                }}
                onDelete={handleDeleteMessage}
                onRetryMessage={handleRetryMessage}
                onCancelContext={() => {
                  setReplyingTo(null);
                  setEditingMessage(null);
                }}
                onSendMessage={handleSendMessage}
                onTyping={handleComposerTyping}
                onStopTyping={handleComposerStopTyping}
                onLoadOlder={handleLoadOlderMessages}
                onBackMobile={() => setMobileShowChat(false)}
                onToggleInfo={() => setInfoOpen((prev) => !prev)}
                onInviteMember={() => {
                  setInfoOpen(true);
                  setInviteOpenSignal((n) => n + 1);
                }}
                onNewChat={() => {
                  setNewChatInitialTab(activeTab === "groups" ? "group" : "direct");
                  setNewChatOpen(true);
                }}
              />
            </div>

            <InfoPanel
              conversation={selectedConversation}
              currentUserId={user?.id}
              isOpen={infoOpen}
              inviteOpenSignal={inviteOpenSignal}
              onClose={() => setInfoOpen(false)}
              onAddMembers={handleAddMembers}
              onRemoveMember={handleRemoveMember}
              onToggleAdmin={handleToggleAdmin}
              onLeaveGroup={handleLeaveGroup}
              onToggleMute={handleToggleMute}
              onOpenSearch={() => setSearchOpen(true)}
            />

            {/* Physical Right-Edge Hobonichi Index Divider Tabs */}
            <aside
              aria-label="Thread index divider tabs"
              className="hidden md:flex w-8 shrink-0 border-l border-[var(--border)] bg-[var(--canvas)] flex-col pt-4 gap-1.5 pr-1 select-none"
            >
              {[
                { id: "all", label: "ALL" },
                { id: "direct", label: "DIRECT" },
                { id: "groups", label: "GROUPS" },
                { id: "unread", label: "UNREAD", count: unreadTotal },
              ].map((tab) => {
                const isActive = sidebarFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSidebarFilter(tab.id)}
                    aria-pressed={isActive}
                    title={`Filter: ${tab.label}`}
                    className={`-ml-px py-3 px-1 rounded-r-md border-y border-r text-[10px] font-mono uppercase tracking-[0.14em] [writing-mode:vertical-rl] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[var(--surface)] border-[var(--seal)] text-[var(--seal)] font-semibold"
                        : "bg-[var(--elevated)] border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.id === "unread" && tab.count > 0 && (
                      <span className="inline-block w-1.5 h-1.5 bg-[var(--seal)] rounded-[1px]" />
                    )}
                  </button>
                );
              })}
            </aside>
          </>
        )}
      </div>

      {!mobileShowChat && (
        <MobileBottomNav
          activeTab={activeTab}
          onTabChange={handleTabChange}
          onOpenSearch={() => setSearchOpen(true)}
          onNewChat={() => {
            setNewChatInitialTab(activeTab === "groups" ? "group" : "direct");
            setNewChatOpen(true);
          }}
        />
      )}

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        conversations={conversationsWithLiveState}
        onSelectConversation={handleSelectConversation}
        onStartPrivateChat={handleStartPrivateChat}
      />

      <NewConversationModal
        isOpen={newChatOpen}
        initialTab={newChatInitialTab}
        onClose={() => setNewChatOpen(false)}
        onStartPrivateChat={handleStartPrivateChat}
        onCreateGroup={handleCreateGroup}
      />
    </div>
  );
}

export default function App() {
  const navigate = useNavigate();

  return (
    <ThemeProvider>
      <Routes>
        <Route
          path="/"
          element={
            <LandingPage
              onLaunchApp={() => navigate("/dashboard")}
              onOpenAuth={() => navigate("/auth")}
              onGetStarted={() => navigate("/auth?mode=register")}
            />
          }
        />

        <Route element={<PublicOnlyRoute />}>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/login" element={<AuthPage initialMode="login" />} />
          <Route path="/register" element={<AuthPage initialMode="register" />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<DashboardWorkspace initialTab="inbox" />} />
          <Route path="/settings" element={<DashboardWorkspace initialTab="settings" />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ThemeProvider>
  );
}
