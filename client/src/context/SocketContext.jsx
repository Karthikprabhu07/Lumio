import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useAuth } from "./AuthContext";
import { disconnectSocketClient, getSocketClient } from "../socket/socketClient";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState(() => new Set());
  const [hasPresenceSnapshot, setHasPresenceSnapshot] = useState(false);

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      disconnectSocketClient();
      setSocket(null);
      setIsConnected(false);
      setOnlineUserIds(new Set());
      setHasPresenceSnapshot(false);
      return;
    }

    const client = getSocketClient();
    setSocket(client);

    const handleConnect = () => {
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handlePresenceSnapshot = ({ onlineUserIds: ids = [] } = {}) => {
      setOnlineUserIds(new Set(ids));
      setHasPresenceSnapshot(true);
    };

    const handleUserOnline = ({ userId } = {}) => {
      if (!userId) return;
      setOnlineUserIds((prev) => {
        if (prev.has(userId)) return prev;
        const next = new Set(prev);
        next.add(userId);
        return next;
      });
    };

    const handleUserOffline = ({ userId } = {}) => {
      if (!userId) return;
      setOnlineUserIds((prev) => {
        if (!prev.has(userId)) return prev;
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    };

    client.on("connect", handleConnect);
    client.on("disconnect", handleDisconnect);
    client.on("presence:snapshot", handlePresenceSnapshot);
    client.on("user:online", handleUserOnline);
    client.on("user:offline", handleUserOffline);

    if (!client.connected) {
      client.connect();
    } else {
      setIsConnected(true);
    }

    return () => {
      client.off("connect", handleConnect);
      client.off("disconnect", handleDisconnect);
      client.off("presence:snapshot", handlePresenceSnapshot);
      client.off("user:online", handleUserOnline);
      client.off("user:offline", handleUserOffline);
      client.disconnect();
      setIsConnected(false);
    };
  }, [isAuthenticated, user?.id]);

  const joinRoom = useCallback(
    (conversationId) =>
      new Promise((resolve) => {
        if (!socket || !conversationId) {
          resolve({ ok: false });
          return;
        }
        socket.emit("chat:join", { conversationId }, (ack) => {
          resolve(ack || { ok: true });
        });
      }),
    [socket]
  );

  const leaveRoom = useCallback(
    (conversationId) => {
      if (!socket || !conversationId) return;
      socket.emit("chat:leave", { conversationId });
    },
    [socket]
  );

  const emitTyping = useCallback(
    (conversationId) => {
      if (!socket || !socket.connected || !conversationId) return;
      socket.emit("chat:typing", { conversationId });
    },
    [socket]
  );

  const emitStopTyping = useCallback(
    (conversationId) => {
      if (!socket || !socket.connected || !conversationId) return;
      socket.emit("chat:stopTyping", { conversationId });
    },
    [socket]
  );

  const emitDelivered = useCallback(
    (conversationId, messageIds) => {
      if (!socket || !socket.connected || !conversationId) return;
      socket.emit("chat:delivered", { conversationId, messageIds });
    },
    [socket]
  );

  const emitRead = useCallback(
    (conversationId, messageIds = null) => {
      if (!socket || !socket.connected || !conversationId) return;
      socket.emit("chat:read", { conversationId, messageIds });
    },
    [socket]
  );

  const sendMessageSocket = useCallback(
    ({
      conversationId,
      content,
      replyToId = null,
      clientTempId = null,
      isEncrypted = false,
      iv = null,
    }) =>
      new Promise((resolve, reject) => {
        if (!socket || !socket.connected) {
          reject(new Error("Socket is not connected"));
          return;
        }
        socket
          .timeout(10000)
          .emit(
            "chat:send",
            {
              conversationId,
              content,
              replyToId,
              clientTempId,
              ...(isEncrypted && { isEncrypted: true, iv }),
            },
            (err, ack) => {
              if (err) {
                reject(new Error("Message send timed out"));
                return;
              }
              if (!ack?.ok) {
                reject(new Error(ack?.message || "Failed to send message"));
                return;
              }
              resolve(ack.message);
            }
          );
      }),
    [socket]
  );

  const editMessageSocket = useCallback(
    ({ messageId, content, isEncrypted = false, iv = null }) =>
      new Promise((resolve, reject) => {
        if (!socket || !socket.connected) {
          reject(new Error("Socket is not connected"));
          return;
        }
        socket.emit(
          "message:edit",
          {
            messageId,
            content,
            ...(isEncrypted && { isEncrypted: true, iv }),
          },
          (ack) => {
            if (!ack?.ok) {
              reject(new Error(ack?.message || "Failed to edit message"));
              return;
            }
            resolve(ack.message);
          }
        );
      }),
    [socket]
  );

  const deleteMessageSocket = useCallback(
    ({ messageId }) =>
      new Promise((resolve, reject) => {
        if (!socket || !socket.connected) {
          reject(new Error("Socket is not connected"));
          return;
        }
        socket.emit("message:delete", { messageId }, (ack) => {
          if (!ack?.ok) {
            reject(new Error(ack?.message || "Failed to delete message"));
            return;
          }
          resolve(ack);
        });
      }),
    [socket]
  );

  const value = useMemo(
    () => ({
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
    }),
    [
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
    ]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
}
