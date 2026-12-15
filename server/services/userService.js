import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { escapeRegex } from "../utils/chatHelpers.js";
import {
  generateUniqueConnectCode,
  isValidConnectCodeFormat,
  normalizeConnectCode,
  parseAndValidatePublicKeyJwk,
  toPublicContactProfile,
  toSafeUser,
} from "../utils/userHelpers.js";

// Locked down to only return users who already share a conversation with the caller (never strangers)
export const searchUsers = async ({ query = "", currentUserId, limit = 20 }) => {
  const safeLimit = Math.min(Math.max(Number(limit) || 20, 1), 50);
  const trimmed = String(query || "").trim().replace(/^@+/, "");

  const existingConversations = await Conversation.find({
    participants: currentUserId,
  })
    .select("participants")
    .lean();

  const meId = currentUserId.toString();
  const connectedIds = new Set();

  for (const conv of existingConversations) {
    for (const pid of conv.participants || []) {
      const idStr = pid.toString();
      if (idStr !== meId) {
        connectedIds.add(idStr);
      }
    }
  }

  if (connectedIds.size === 0) {
    return [];
  }

  const filter = {
    _id: { $in: Array.from(connectedIds) },
  };

  if (trimmed) {
    const pattern = new RegExp(escapeRegex(trimmed), "i");
    filter.$or = [{ name: pattern }, { username: pattern }];
  }

  const users = await User.find(filter)
    .sort({ presence: 1, name: 1 })
    .limit(safeLimit);

  return users.map(toSafeUser);
};

export const connectUserByCode = async ({ code, currentUserId }) => {
  const normalizedCode = normalizeConnectCode(code);

  if (!normalizedCode || !isValidConnectCodeFormat(normalizedCode)) {
    throw new AppError("Please enter a valid connect code (format: LM-XXXX-XXXX)", 400);
  }

  const matchedUser = await User.findOne({ connectCode: normalizedCode });
  if (!matchedUser) {
    throw new AppError("No user found with that connect code", 404);
  }

  if (matchedUser._id.toString() === currentUserId.toString()) {
    throw new AppError("You cannot connect with your own connect code", 400);
  }

  return toPublicContactProfile(matchedUser);
};

export const regenerateUserConnectCode = async (currentUserId) => {
  const user = await User.findById(currentUserId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  user.connectCode = await generateUniqueConnectCode(User, user.connectCode || null);
  await user.save();

  return toSafeUser(user);
};

export const updateUserPublicKey = async (currentUserId, rawPublicKey) => {
  const validatedPublicKey = parseAndValidatePublicKeyJwk(rawPublicKey);

  const user = await User.findByIdAndUpdate(
    currentUserId,
    { $set: { publicKey: validatedPublicKey } },
    { new: true }
  );

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return toSafeUser(user);
};
