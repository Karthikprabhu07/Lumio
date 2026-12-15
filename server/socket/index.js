import { Server } from "socket.io";
import User from "../models/User.js";
import { socketAuthMiddleware } from "./socketAuth.js";
import { registerChatHandlers } from "./chatHandlers.js";
import { setIO } from "./ioInstance.js";
import { markAllPendingMessagesDeliveredForUser } from "../services/messageService.js";
import { broadcastMessagesDelivered } from "./broadcaster.js";
import { getCorsOptions } from "../utils/corsConfig.js";

const onlineUsers = new Map();

export const getOnlineUserIds = () => Array.from(onlineUsers.keys());

export const initSocketServer = (httpServer) => {
  const io = new Server(httpServer, {
    cors: getCorsOptions(),
    pingInterval: 25000,
    pingTimeout: 20000,
  });

  setIO(io);
  io.use(socketAuthMiddleware);

  io.on("connection", async (socket) => {
    const userId = socket.user.id;
    socket.join(`user:${userId}`);

    const existingSockets = onlineUsers.get(userId);
    const wasOffline = !existingSockets || existingSockets.size === 0;
    const userSockets = existingSockets || new Set();
    userSockets.add(socket.id);
    onlineUsers.set(userId, userSockets);

    socket.emit("presence:snapshot", {
      onlineUserIds: getOnlineUserIds(),
    });

    if (wasOffline) {
      const now = new Date();
      User.findByIdAndUpdate(userId, {
        presence: "online",
        lastSeen: now,
      }).catch(() => {});

      io.emit("user:online", {
        userId,
        presence: "online",
        lastSeen: now.toISOString(),
      });
    }

    registerChatHandlers(io, socket);

    markAllPendingMessagesDeliveredForUser(userId)
      .then((updates) => {
        for (const item of updates) {
          broadcastMessagesDelivered(io, item);
        }
      })
      .catch(() => {});

    socket.on("disconnect", () => {
      if (socket.joinedConversations) {
        for (const conversationId of socket.joinedConversations) {
          socket.to(`conv:${conversationId}`).emit("chat:stopTyping", {
            conversationId,
            userId,
          });
        }
      }

      const socketsForUser = onlineUsers.get(userId);
      if (socketsForUser) {
        socketsForUser.delete(socket.id);
        if (socketsForUser.size === 0) {
          onlineUsers.delete(userId);
          const now = new Date();
          User.findByIdAndUpdate(userId, {
            presence: "offline",
            lastSeen: now,
          }).catch(() => {});

          io.emit("user:offline", {
            userId,
            presence: "offline",
            lastSeen: now.toISOString(),
          });
        }
      }
    });
  });

  return io;
};
