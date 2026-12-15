import User from "../models/User.js";
import { AppError } from "./errorMiddleware.js";
import { extractTokenFromRequest, verifyAuthToken } from "../utils/jwt.js";
import { assertConversationMember } from "../services/conversationService.js";

export const protect = async (req, _res, next) => {
  try {
    const cookieToken = req.cookies?.lumio_token || extractTokenFromRequest(req);
    const bearerToken = req.headers.authorization?.startsWith("Bearer ")
      ? req.headers.authorization.split(" ")[1]?.trim()
      : null;
    const token = cookieToken || bearerToken || null;
    if (!token) {
      return next(new AppError("Authentication required", 401));
    }

    const decoded = verifyAuthToken(token);
    if (!decoded?.id) {
      return next(new AppError("Invalid authentication token", 401));
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      return next(new AppError("Authenticated user no longer exists", 401));
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      username: user.username,
      email: user.email,
    };
    req.currentUser = user;

    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return next(new AppError("Invalid or expired authentication token", 401));
    }
    return next(error);
  }
};

export const requireConversationMember = async (req, _res, next) => {
  try {
    await assertConversationMember(req.params.conversationId, req.user.id);
    return next();
  } catch (error) {
    return next(error);
  }
};
