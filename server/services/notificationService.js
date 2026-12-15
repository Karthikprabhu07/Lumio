import Notification from "../models/Notification.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { isValidObjectId } from "../utils/chatHelpers.js";
import { formatNotification } from "../utils/chatSerializers.js";

export const getUserNotifications = async (currentUserId, limit = 30) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 30, 1), 100);

  const [items, unreadCount] = await Promise.all([
    Notification.find({ recipient: currentUserId })
      .sort({ createdAt: -1 })
      .limit(safeLimit),
    Notification.countDocuments({ recipient: currentUserId, read: false }),
  ]);

  return {
    notifications: items.map(formatNotification),
    unreadCount,
  };
};

export const markAllNotificationsAsRead = async (currentUserId) => {
  await Notification.updateMany(
    { recipient: currentUserId, read: false },
    { read: true, readAt: new Date() }
  );

  return { unreadCount: 0 };
};

export const markSingleNotificationAsRead = async (notificationId, currentUserId) => {
  if (!isValidObjectId(notificationId)) {
    throw new AppError("Invalid notification ID", 400);
  }

  const notification = await Notification.findOneAndUpdate(
    { _id: notificationId, recipient: currentUserId },
    { read: true, readAt: new Date() },
    { new: true }
  );

  if (!notification) {
    throw new AppError("Notification not found", 404);
  }

  return formatNotification(notification);
};
