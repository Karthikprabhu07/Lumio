import {
  getUserNotifications,
  markAllNotificationsAsRead,
  markSingleNotificationAsRead,
} from "../services/notificationService.js";

export const listNotifications = async (req, res, next) => {
  try {
    const result = await getUserNotifications(req.user.id, req.query.limit);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const markAllRead = async (req, res, next) => {
  try {
    const result = await markAllNotificationsAsRead(req.user.id);
    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const markOneRead = async (req, res, next) => {
  try {
    const notification = await markSingleNotificationAsRead(
      req.params.notificationId,
      req.user.id
    );
    res.status(200).json({
      success: true,
      notification,
    });
  } catch (error) {
    next(error);
  }
};
