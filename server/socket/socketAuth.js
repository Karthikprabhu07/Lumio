import User from "../models/User.js";
import { getCookieName, verifyAuthToken } from "../utils/jwt.js";

const parseCookies = (cookieHeader = "") => {
  const cookies = {};
  if (!cookieHeader || typeof cookieHeader !== "string") return cookies;

  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(val);
    } catch {
      cookies[key] = val;
    }
  }

  return cookies;
};

export const extractTokenFromHandshake = (socket) => {
  const cookies = parseCookies(socket.handshake?.headers?.cookie);
  const cookieToken = cookies.lumio_token || cookies[getCookieName()];
  if (cookieToken) return cookieToken;

  const authToken = socket.handshake?.auth?.token;
  if (typeof authToken === "string" && authToken.trim()) {
    return authToken.replace(/^Bearer\s+/i, "").trim();
  }

  const authHeader = socket.handshake?.headers?.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  return null;
};

export const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = extractTokenFromHandshake(socket);
    if (!token) {
      return next(new Error("Authentication required"));
    }

    const decoded = verifyAuthToken(token);
    if (!decoded?.id) {
      return next(new Error("Invalid authentication token"));
    }

    const user = await User.findById(decoded.id).select("name username email presence");
    if (!user) {
      return next(new Error("Authenticated user no longer exists"));
    }

    socket.user = {
      id: user._id.toString(),
      name: user.name,
      username: user.username,
    };

    return next();
  } catch {
    return next(new Error("Invalid or expired authentication token"));
  }
};
