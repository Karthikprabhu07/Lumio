import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { X } from "lucide-react";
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
import { playIncomingChime } from "./utils/soundEngine";
import { formatMessageTime } from "./utils/formatTime";
import {
  initializeNotifications,
  isSystemNotificationsEnabled,
  showSystemNotification,
  subscribeNotificationClicks,
} from "./utils/notificationManager";
import {
  decryptMessage,
  decryptMessageRecord,
  deriveSharedKey,
  encryptMessage,
  getLocalPrivateKeyJwk,
} from "./utils/cryptoEngine";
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
  markAllNotificationsReadRequest,
  markConversationReadRequest,
  removeGroupMemberRequest,
  sendMessageRequest,
  startPrivateChatRequest,
  toggleMuteConversationRequest,
  updateGroupAdminRequest,
  updateGroupRequest,
  uploadAttachmentRequest,
  uploadGroupAvatarRequest,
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
  const [infoOpen, setInfoOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1280 : false
  );
  const [inviteOpenSignal, setInviteOpenSignal] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [inAppBanner, setInAppBanner] = useState(null);
  const [newChatInitialTab, setNewChatInitialTab] = useState("direct");
  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);

  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;

  const mobileShowChatRef = useRef(mobileShowChat);
  mobileShowChatRef.current = mobileShowChat;

  const infoOpenRef = useRef(infoOpen);
  infoOpenRef.current = infoOpen;

  const searchOpenRef = useRef(searchOpen);
  searchOpenRef.current = searchOpen;

  const newChatOpenRef = useRef(newChatOpen);
  newChatOpenRef.current = newChatOpen;

  const notificationsOpenRef = useRef(notificationsOpen);
  notificationsOpenRef.current = notificationsOpen;

  const selectConversationRef = useRef(null);

  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;

  const typingTimersRef = useRef(new Map());
  const pendingSendTimersRef = useRef(new Map());
  const inAppBannerTimerRef = useRef(null);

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

  const resolveSharedKeyForConv = useCallback(async (conv) => {
    const uid = userRef.current?.id || userRef.current?._id;
    if (!uid || !conv || conv.type !== "private" || !conv.otherUserPublicKey) {
      return null;
    }
    const myPriv = getLocalPrivateKeyJwk(uid);
    if (!myPriv) return null;
    return deriveSharedKey(myPriv, conv.otherUserPublicKey);
  }, []);

  const hydrateConversationPreview = useCallback(
    async (conv) => {
      if (
        !conv ||
        conv.type !== "private" ||
        !conv.lastMessageMeta?.isEncrypted ||
        !conv.lastMessageMeta?.iv ||
        !conv.lastMessageMeta?.content
      ) {
        return conv;
      }

      const sharedKey = await resolveSharedKeyForConv(conv);
      const decryptedPreview = await decryptMessage(
        conv.lastMessageMeta.content,
        conv.lastMessageMeta.iv,
        sharedKey
      );
      return {
        ...conv,
        lastMessage: decryptedPreview,
      };
    },
    [resolveSharedKeyForConv]
  );

  const decryptMessagesForConv = useCallback(
    async (convId, messageList = [], explicitConv = null) => {
      if (!messageList.length) return messageList;
      const needsDecryption = messageList.some(
        (m) => m?.isEncrypted || m?.replyTo?.isEncrypted
      );
      if (!needsDecryption) return messageList;

      let targetConv =
        explicitConv || conversationsRef.current.find((c) => c.id === convId) || null;
      if ((!targetConv || (targetConv.type === "private" && !targetConv.otherUserPublicKey)) && convId) {
        try {
          const details = await getConversationDetailsRequest(convId);
          if (details?.conversation) {
            targetConv = await hydrateConversationPreview(details.conversation);
            upsertConversation(targetConv);
          }
        } catch {
          // Ignore detail refresh failure; decryptMessage handles missing keys safely
        }
      }

      const sharedKey = await resolveSharedKeyForConv(targetConv);
      return Promise.all(messageList.map((m) => decryptMessageRecord(m, sharedKey)));
    },
    [hydrateConversationPreview, resolveSharedKeyForConv, upsertConversation]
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

      let targetConv = conversationsRef.current.find((c) => c.id === conversationId);
      let payloadContent = content;
      let isEncrypted = false;
      let iv = null;

      try {
        const sharedKey = await resolveSharedKeyForConv(targetConv);
        if (sharedKey) {
          const encrypted = await encryptMessage(content, sharedKey);
          payloadContent = encrypted.ciphertext;
          iv = encrypted.iv;
          isEncrypted = true;
        }
      } catch {
        if (!timedOut && pendingSendTimersRef.current.has(clientTempId)) {
          markOptimisticFailed(conversationId, clientTempId);
        }
        return;
      }

      if (timedOut || !pendingSendTimersRef.current.has(clientTempId)) return;

      let sentMessage = null;
      try {
        if (isConnectedRef.current) {
          try {
            sentMessage = await sendMessageSocket({
              conversationId,
              content: payloadContent,
              replyToId,
              clientTempId,
              isEncrypted,
              iv,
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
                { content: payloadContent, replyToId, clientTempId, isEncrypted, iv },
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
            { content: payloadContent, replyToId, clientTempId, isEncrypted, iv },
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
        const [decryptedSent] = await decryptMessagesForConv(
          conversationId,
          [sentMessage],
          targetConv
        );
        const finalMsg = decryptedSent || sentMessage;
        const reconciledMessage =
          finalMsg.clientTempId || !clientTempId
            ? finalMsg
            : { ...finalMsg, clientTempId };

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
              lastMessageAt:
                reconciledMessage.createdAt || conv.lastMessageAt || new Date().toISOString(),
              timestamp: reconciledMessage.createdAt
                ? formatMessageTime(reconciledMessage.createdAt, reconciledMessage.timestamp)
                : reconciledMessage.timestamp,
              unread: 0,
            },
            false
          );
        }
      }
    },
    [
      clearPendingSend,
      decryptMessagesForConv,
      markOptimisticFailed,
      resolveSharedKeyForConv,
      sendMessageSocket,
      upsertConversation,
    ]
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
      const rawList = convData.conversations || [];
      const list = await Promise.all(rawList.map((c) => hydrateConversationPreview(c)));
      setConversations(list);
      setUnreadAlerts(notifData.unreadCount || 0);
      setSelectedId((prev) => {
        if (prev && list.some((c) => c.id === prev)) return prev;
        return list[0]?.id || null;
      });
    } finally {
      setLoadingConversations(false);
    }
  }, [hydrateConversationPreview]);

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
        const decryptedMessages = await decryptMessagesForConv(
          selectedId,
          data.messages || []
        );
        if (!active) return;
        setMessagesMap((prev) => ({
          ...prev,
          [selectedId]: decryptedMessages,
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
  }, [selectedId, isConnected, emitRead, decryptMessagesForConv]);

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
      const incomingConvId = String(
        conversationId || message.conversationId || message.conversation || ""
      );
      if (!incomingConvId || !message) return;

      clearUserTyping(incomingConvId, message.senderId);
      if (message.clientTempId) {
        clearPendingSend(message.clientTempId);
      }

      let knownConv =
        conversationsRef.current.find((c) => String(c.id) === incomingConvId) || null;
      if (
        (!knownConv || (message.isEncrypted && knownConv.type === "private" && !knownConv.otherUserPublicKey))
      ) {
        try {
          const details = await getConversationDetailsRequest(incomingConvId);
          if (details?.conversation) {
            knownConv = await hydrateConversationPreview(details.conversation);
          }
        } catch {
          // Ignore if inaccessible
        }
      }

      const [decryptedMessage] = await decryptMessagesForConv(
        incomingConvId,
        [message],
        knownConv
      );
      const resolvedMessage = decryptedMessage || message;

      setMessagesMap((prev) => {
        const existing = prev[incomingConvId];
        if (!existing && incomingConvId !== String(selectedIdRef.current || "")) {
          return prev;
        }
        const list = existing || [];
        const nextList = reconcileIncomingMessage(list, resolvedMessage);
        if (nextList === list) {
          return prev;
        }
        return {
          ...prev,
          [incomingConvId]: nextList,
        };
      });

      const senderId = String(
        resolvedMessage.senderId || resolvedMessage.sender?._id || resolvedMessage.sender || ""
      );
      const currentUserId = String(user?.id || user?._id || "");
      const activeConvId = String(selectedIdRef.current || "");

      const isOwnMessage = Boolean(senderId && currentUserId && senderId === currentUserId);
      const isCurrentlyOpen =
        incomingConvId === activeConvId &&
        activeTabRef.current !== "settings" &&
        document.visibilityState === "visible";

      const isConversationMuted = Boolean(knownConv?.muted);
      const isOtherConversation =
        incomingConvId !== activeConvId || activeTabRef.current === "settings";

      if (!isOwnMessage) {
        emitDelivered(incomingConvId, [resolvedMessage.id]);
        if (isCurrentlyOpen) {
          emitRead(incomingConvId, [resolvedMessage.id]);
        }
        if (!isConversationMuted && (document.hidden || isOtherConversation)) {
          playIncomingChime();

          const senderLabel = resolvedMessage.senderName || knownConv?.name || "New message";
          const notifTitle =
            knownConv?.type === "group"
              ? `${senderLabel} in ${knownConv.name}`
              : senderLabel;
          const rawContent = resolvedMessage.content;
          const previewContent =
            resolvedMessage.isEncrypted &&
            (!rawContent || rawContent === "[Encrypted on another device]")
              ? "Encrypted message"
              : rawContent;
          const notifBody =
            previewContent ||
            (resolvedMessage.attachment?.name
              ? `Sent ${resolvedMessage.attachment.name}`
              : "New message");

          if (isSystemNotificationsEnabled()) {
            showSystemNotification({
              title: notifTitle,
              body: notifBody,
              conversationId: incomingConvId,
              onSelect: (cid) => selectConversationRef.current?.(cid),
            });

            if (inAppBannerTimerRef.current) {
              clearTimeout(inAppBannerTimerRef.current);
            }
            const initials =
              notifTitle
                .trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((w) => w[0]?.toUpperCase() || "")
                .join("") || "LM";
            setInAppBanner({
              id: resolvedMessage.id || `${incomingConvId}-${Date.now()}`,
              conversationId: incomingConvId,
              title: notifTitle,
              body: notifBody,
              avatarUrl: resolvedMessage.senderAvatar || knownConv?.avatar || "",
              initials,
            });
            inAppBannerTimerRef.current = setTimeout(() => {
              setInAppBanner(null);
            }, 5000);
          }
        }
      }

      if (knownConv) {
        const textSummary =
          resolvedMessage.content ||
          (resolvedMessage.attachment?.name ? `Shared ${resolvedMessage.attachment.name}` : "");
        const preview =
          knownConv.type === "group"
            ? `${resolvedMessage.senderName.split(" ")[0]}: ${textSummary}`
            : textSummary;

        upsertConversation(
          {
            ...knownConv,
            lastMessage: preview,
            lastMessageAt: resolvedMessage.createdAt || new Date().toISOString(),
            timestamp: resolvedMessage.createdAt
              ? formatMessageTime(resolvedMessage.createdAt, resolvedMessage.timestamp)
              : resolvedMessage.timestamp,
            unread:
              isCurrentlyOpen || isOwnMessage ? 0 : (knownConv.unread || 0) + 1,
          },
          true
        );

        if (resolvedMessage.attachment) {
          getConversationDetailsRequest(incomingConvId)
            .then(async (d) => {
              if (d.conversation) {
                upsertConversation(await hydrateConversationPreview(d.conversation));
              }
            })
            .catch(() => {});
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

    const handleMessageEdit = async ({ conversationId, message, isLastMessage } = {}) => {
      if (!conversationId || !message) return;
      const known = conversationsRef.current.find((c) => c.id === conversationId);
      const [decrypted] = await decryptMessagesForConv(conversationId, [message], known);
      const resolved = decrypted || message;

      setMessagesMap((prev) => {
        const list = prev[conversationId];
        if (!list) return prev;
        return {
          ...prev,
          [conversationId]: list.map((m) => (m.id === resolved.id ? resolved : m)),
        };
      });

      if (isLastMessage && known) {
        const preview =
          known.type === "group"
            ? `${resolved.senderName.split(" ")[0]}: ${resolved.content}`
            : resolved.content;
        upsertConversation({ ...known, lastMessage: preview });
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
        String(notification.conversationId || "") !== String(selectedIdRef.current || "") ||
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
          upsertConversation(await hydrateConversationPreview(data.conversation));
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

    const handleConversationRemoved = ({ conversationId } = {}) => {
      if (!conversationId) return;
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== conversationId);
        setSelectedId((curr) =>
          curr === conversationId ? next[0]?.id || null : curr
        );
        return next;
      });
      if (String(selectedIdRef.current || "") === String(conversationId)) {
        setMobileShowChat(false);
        setInfoOpen(false);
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
    socket.on("conversation:removed", handleConversationRemoved);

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
      socket.off("conversation:removed", handleConversationRemoved);
    };
  }, [
    socket,
    user?.id,
    upsertConversation,
    clearUserTyping,
    clearPendingSend,
    emitDelivered,
    emitRead,
    decryptMessagesForConv,
    hydrateConversationPreview,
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

  useEffect(() => {
    const capApp = typeof window !== "undefined" ? window.Capacitor?.Plugins?.App : null;

    const handleHardwareBack = ({ canGoBack = false } = {}) => {
      if (notificationsOpenRef.current) {
        setNotificationsOpen(false);
        return true;
      }
      if (searchOpenRef.current) {
        setSearchOpen(false);
        return true;
      }
      if (newChatOpenRef.current) {
        setNewChatOpen(false);
        return true;
      }
      if (infoOpenRef.current && typeof window !== "undefined" && window.innerWidth < 1280) {
        setInfoOpen(false);
        return true;
      }
      if (mobileShowChatRef.current) {
        setMobileShowChat(false);
        return true;
      }
      if (activeTabRef.current === "settings") {
        setActiveTab("inbox");
        setMobileShowChat(false);
        setSidebarFilter("all");
        navigate("/dashboard");
        return true;
      }
      if (canGoBack && typeof window !== "undefined") {
        window.history.back();
        return true;
      }
      capApp?.exitApp?.();
      return false;
    };

    let listenerHandle = null;
    if (capApp?.addListener) {
      Promise.resolve(capApp.addListener("backButton", handleHardwareBack))
        .then((handle) => {
          listenerHandle = handle;
        })
        .catch(() => {});
    }

    const onWebViewBack = (e) => {
      if (handleHardwareBack({ canGoBack: false })) {
        e?.preventDefault?.();
      }
    };
    document.addEventListener("backbutton", onWebViewBack);

    return () => {
      document.removeEventListener("backbutton", onWebViewBack);
      if (listenerHandle?.remove) {
        Promise.resolve(listenerHandle.remove()).catch(() => {});
      }
    };
  }, [navigate]);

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

  const unreadNotificationItems = useMemo(
    () =>
      conversationsWithLiveState
        .filter((c) => (c.unread || 0) > 0)
        .sort(
          (a, b) =>
            new Date(b.lastMessageAt || 0).getTime() -
            new Date(a.lastMessageAt || 0).getTime()
        ),
    [conversationsWithLiveState]
  );

  const totalUnreadCount = useMemo(() => {
    const convUnreadSum = unreadNotificationItems.reduce(
      (sum, c) => sum + (c.unread || 0),
      0
    );
    return convUnreadSum > 0 ? convUnreadSum : unreadAlerts;
  }, [unreadNotificationItems, unreadAlerts]);

  const handleMarkAllNotificationsRead = useCallback(async () => {
    const unreadIds = conversationsRef.current
      .filter((c) => (c.unread || 0) > 0)
      .map((c) => c.id);

    setUnreadAlerts(0);
    setConversations((prev) =>
      prev.map((c) => (c.unread > 0 ? { ...c, unread: 0 } : c))
    );

    if (isConnectedRef.current) {
      for (const id of unreadIds) {
        emitRead(id);
      }
    }

    await Promise.allSettled([
      markAllNotificationsReadRequest(),
      ...unreadIds.map((id) => markConversationReadRequest(id)),
    ]);
  }, [emitRead]);

  useEffect(() => {
    void initializeNotifications();
    const unsubscribeNotifClicks = subscribeNotificationClicks((cid) => {
      if (cid) selectConversationRef.current?.(cid);
    });
    return () => {
      unsubscribeNotifClicks();
      if (inAppBannerTimerRef.current) {
        clearTimeout(inAppBannerTimerRef.current);
      }
    };
  }, []);

  const handleSelectConversation = async (id) => {
    setNotificationsOpen(false);
    setInAppBanner((prev) =>
      prev && String(prev.conversationId) === String(id) ? null : prev
    );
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
  selectConversationRef.current = handleSelectConversation;

  const handleComposerTyping = useCallback(() => {
    if (selectedId) emitTyping(selectedId);
  }, [selectedId, emitTyping]);

  const handleComposerStopTyping = useCallback(() => {
    if (selectedId) emitStopTyping(selectedId);
  }, [selectedId, emitStopTyping]);

  const handleStartPrivateChat = async (recipientId) => {
    const data = await startPrivateChatRequest(recipientId);
    if (data.conversation) {
      upsertConversation(await hydrateConversationPreview(data.conversation), true);
      setSelectedId(data.conversation.id);
      setActiveTab("inbox");
      navigate("/dashboard");
      setMobileShowChat(true);
    }
  };

  const handleCreateGroup = async (payload) => {
    const data = await createGroupChatRequest(payload);
    if (data.conversation) {
      upsertConversation(await hydrateConversationPreview(data.conversation), true);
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
    const decryptedOlder = await decryptMessagesForConv(
      selectedId,
      data.messages || []
    );
    setMessagesMap((prev) => ({
      ...prev,
      [selectedId]: [...decryptedOlder, ...(prev[selectedId] || [])],
    }));
    setHasMoreMap((prev) => ({
      ...prev,
      [selectedId]: Boolean(data.hasMore),
    }));
  };

  const handleSendMessage = async ({ text, file = null }) => {
    if (!selectedId) return;

    if (editingMessage) {
      const targetConv = conversationsRef.current.find((c) => c.id === selectedId);
      const sharedKey = await resolveSharedKeyForConv(targetConv);
      let payloadContent = text;
      let isEncrypted = false;
      let iv = null;

      if (sharedKey) {
        const enc = await encryptMessage(text, sharedKey);
        payloadContent = enc.ciphertext;
        iv = enc.iv;
        isEncrypted = true;
      }

      let editedMsg = null;
      if (isConnected) {
        try {
          editedMsg = await editMessageSocket({
            messageId: editingMessage.id,
            content: payloadContent,
            isEncrypted,
            iv,
          });
        } catch {
          const data = await editMessageRequest(editingMessage.id, {
            content: payloadContent,
            isEncrypted,
            iv,
          });
          editedMsg = data.message;
        }
      } else {
        const data = await editMessageRequest(editingMessage.id, {
          content: payloadContent,
          isEncrypted,
          iv,
        });
        editedMsg = data.message;
      }

      if (editedMsg) {
        const [decryptedEdited] = await decryptMessagesForConv(
          selectedId,
          [editedMsg],
          targetConv
        );
        const finalEdited = decryptedEdited || { ...editedMsg, content: text };
        setMessagesMap((prev) => ({
          ...prev,
          [selectedId]: (prev[selectedId] || []).map((m) =>
            m.id === editingMessage.id ? finalEdited : m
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
              lastMessageAt: sentMessage.createdAt || new Date().toISOString(),
              timestamp: sentMessage.createdAt
                ? formatMessageTime(sentMessage.createdAt, sentMessage.timestamp)
                : sentMessage.timestamp,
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
    const nowIso = new Date().toISOString();
    const timestamp = formatMessageTime(nowIso);

    const conv = conversationsRef.current.find((c) => c.id === targetConversationId);
    const willEncrypt = Boolean(conv?.type === "private" && conv?.otherUserPublicKey);

    const optimisticMessage = {
      id: clientTempId,
      clientTempId,
      conversationId: targetConversationId,
      senderId: user.id,
      senderName: user.name,
      senderAvatar: user.avatar || "",
      content: text,
      isEncrypted: willEncrypt,
      createdAt: nowIso,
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

    if (conv) {
      const preview =
        conv.type === "group" ? `${user.name.split(" ")[0]}: ${text}` : text;
      upsertConversation(
        {
          ...conv,
          lastMessage: preview,
          lastMessageAt: nowIso,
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

  const handleUpdateGroup = async (conversationId, payload) => {
    const data = await updateGroupRequest(conversationId, payload);
    if (data.conversation) {
      upsertConversation(await hydrateConversationPreview(data.conversation));
    }
  };

  const handleUploadGroupAvatar = async (conversationId, file) => {
    const data = await uploadGroupAvatarRequest(conversationId, file);
    if (data.conversation) {
      upsertConversation(await hydrateConversationPreview(data.conversation));
    }
  };

  const handleAddMembers = async (conversationId, memberIds) => {
    const data = await addGroupMembersRequest(conversationId, memberIds);
    if (data.conversation) {
      upsertConversation(await hydrateConversationPreview(data.conversation));
    }
  };

  const handleRemoveMember = async (conversationId, memberId) => {
    const data = await removeGroupMemberRequest(conversationId, memberId);
    if (data.conversation) {
      upsertConversation(await hydrateConversationPreview(data.conversation));
    }
  };

  const handleToggleAdmin = async (conversationId, memberId, isAdmin) => {
    const data = await updateGroupAdminRequest(conversationId, memberId, isAdmin);
    if (data.conversation) {
      upsertConversation(await hydrateConversationPreview(data.conversation));
    }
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

  return (
    <div className="h-[100dvh] max-h-[100dvh] w-full overflow-hidden flex flex-col md:flex-row bg-[var(--canvas)] bg-quartz-beams text-[var(--text-primary)] md:p-3 md:gap-3 transition-colors duration-200">
      {inAppBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[max(0.75rem,env(safe-area-inset-top))] left-3 right-3 md:left-auto md:right-4 md:w-[360px] z-[70] pointer-events-auto animate-msg-in"
        >
          <div className="quartz-panel quartz-facet rounded-xl p-2.5 flex items-center gap-3 shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
            <button
              type="button"
              onClick={() => {
                const targetCid = inAppBanner.conversationId;
                setInAppBanner(null);
                if (targetCid) handleSelectConversation(targetCid);
              }}
              className="flex-1 min-w-0 flex items-center gap-3 text-left cursor-pointer"
            >
              {inAppBanner.avatarUrl ? (
                <img
                  src={inAppBanner.avatarUrl}
                  alt={inAppBanner.title}
                  className="w-10 h-10 rounded-xl object-cover border border-[var(--bevel-top)] shrink-0"
                />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-[var(--elevated)] border border-[var(--bevel-top)] flex items-center justify-center font-mono text-xs font-semibold text-[var(--text-primary)] shrink-0">
                  {inAppBanner.initials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] shrink-0" />
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {inAppBanner.title}
                  </p>
                </div>
                <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">
                  {inAppBanner.body}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setInAppBanner(null)}
              aria-label="Dismiss notification"
              className="min-w-[36px] min-h-[36px] rounded-lg flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--hover-surface)] cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <TopCommandBar
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onOpenSearch={() => setSearchOpen(true)}
        onLogout={handleLogout}
        unreadAlerts={totalUnreadCount}
        currentUser={liveUser}
        notificationItems={unreadNotificationItems}
        notificationsOpen={notificationsOpen}
        onNotificationsOpenChange={setNotificationsOpen}
        onSelectConversation={handleSelectConversation}
        onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
        hideMobileHeader={activeTab !== "settings"}
      />

      <div className="flex-1 flex min-h-0 overflow-hidden relative md:gap-3">
        {activeTab === "settings" ? (
          <SettingsPage currentUser={liveUser} />
        ) : (
          <>
            <div
              className={`${
                mobileShowChat ? "hidden md:flex" : "flex"
              } w-full md:w-[280px] md:shrink-0 h-full`}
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
                connectCode={liveUser?.connectCode || ""}
                notificationItems={unreadNotificationItems}
                unreadCount={totalUnreadCount}
                notificationsOpen={notificationsOpen}
                onNotificationsOpenChange={setNotificationsOpen}
                onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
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
                onOpenInfo={() => setInfoOpen(true)}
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
              onUpdateGroup={handleUpdateGroup}
              onUploadGroupAvatar={handleUploadGroupAvatar}
              onAddMembers={handleAddMembers}
              onRemoveMember={handleRemoveMember}
              onToggleAdmin={handleToggleAdmin}
              onLeaveGroup={handleLeaveGroup}
              onToggleMute={handleToggleMute}
              onOpenSearch={() => setSearchOpen(true)}
            />
          </>
        )}
      </div>

      {!mobileShowChat && (
        <MobileBottomNav
          activeTab={activeTab}
          onTabChange={handleTabChange}
        />
      )}

      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        conversations={conversationsWithLiveState}
        messagesMap={messagesMap}
        onSelectConversation={handleSelectConversation}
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
