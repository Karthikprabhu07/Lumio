import User from "../models/User.js";
import { escapeRegex } from "../utils/chatHelpers.js";
import { toSafeUser } from "../utils/userHelpers.js";

export const searchUsers = async ({ query = "", currentUserId, limit = 20 }) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
  const trimmed = String(query || "").trim().replace(/^@+/, "");

  const filter = {
    _id: { $ne: currentUserId },
  };

  if (trimmed) {
    const pattern = new RegExp(escapeRegex(trimmed), "i");
    filter.$or = [{ name: pattern }, { username: pattern }, { email: pattern }];
  }

  const users = await User.find(filter)
    .sort({ presence: 1, name: 1 })
    .limit(safeLimit);

  return users.map(toSafeUser);
};
