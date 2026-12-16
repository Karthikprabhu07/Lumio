import { AppError } from "./errorMiddleware.js";
import { normalizeUsername } from "../utils/userHelpers.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-z0-9_]{3,30}$/;
const ALLOWED_PRESENCE = new Set(["online", "away", "offline"]);
const ALLOWED_PREFERENCE_KEYS = new Set([
  "directMessages",
  "groupInvites",
  "soundAlerts",
  "readReceipts",
]);

export const validateRegister = (req, _res, next) => {
  const { name, username, email, password } = req.body || {};

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 60) {
    return next(new AppError("Full name must be between 2 and 60 characters", 400));
  }

  const normalizedUsername = normalizeUsername(username);
  if (typeof username !== "string" || !USERNAME_REGEX.test(normalizedUsername)) {
    return next(
      new AppError(
        "Username must be 3-30 characters using only letters, numbers, or underscores",
        400
      )
    );
  }

  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return next(new AppError("Please provide a valid email address", 400));
  }

  if (typeof password !== "string" || password.length < 6 || password.length > 128) {
    return next(new AppError("Password must be between 6 and 128 characters", 400));
  }

  req.validatedBody = {
    name: name.trim(),
    username: normalizedUsername,
    email: normalizedEmail,
    password,
  };

  return next();
};

export const validateLogin = (req, _res, next) => {
  const { email, password } = req.body || {};

  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return next(new AppError("Please provide a valid email address", 400));
  }

  if (typeof password !== "string" || password.length === 0 || password.length > 128) {
    return next(new AppError("Password is required", 400));
  }

  req.validatedBody = {
    email: normalizedEmail,
    password,
  };

  return next();
};

export const validateProfileUpdate = (req, _res, next) => {
  const body = req.body || {};
  const updates = {};

  if (body.name !== undefined) {
    if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 60) {
      return next(new AppError("Display name must be between 2 and 60 characters", 400));
    }
    updates.name = body.name.trim();
  }

  if (body.username !== undefined) {
    if (typeof body.username !== "string") {
      return next(new AppError("Invalid username", 400));
    }
    const normalizedUsername = normalizeUsername(body.username);
    if (!USERNAME_REGEX.test(normalizedUsername)) {
      return next(
        new AppError(
          "Username must be 3-30 characters using only letters, numbers, or underscores",
          400
        )
      );
    }
    updates.username = normalizedUsername;
  }

  if (body.bio !== undefined) {
    if (typeof body.bio !== "string" || body.bio.trim().length > 240) {
      return next(new AppError("Bio cannot exceed 240 characters", 400));
    }
    updates.bio = body.bio.trim();
  }

  if (body.presence !== undefined) {
    if (typeof body.presence !== "string" || !ALLOWED_PRESENCE.has(body.presence)) {
      return next(new AppError("Presence must be online, away, or offline", 400));
    }
    updates.presence = body.presence;
  }

  if (body.preferences !== undefined) {
    if (!body.preferences || typeof body.preferences !== "object" || Array.isArray(body.preferences)) {
      return next(new AppError("Preferences must be an object", 400));
    }
    const sanitizedPrefs = {};
    for (const [key, value] of Object.entries(body.preferences)) {
      if (!ALLOWED_PREFERENCE_KEYS.has(key)) {
        return next(new AppError(`Unsupported preference key: ${key}`, 400));
      }
      if (typeof value !== "boolean") {
        return next(new AppError(`Preference "${key}" must be a boolean`, 400));
      }
      sanitizedPrefs[key] = value;
    }
    updates.preferences = sanitizedPrefs;
  }

  if (Object.keys(updates).length === 0) {
    return next(new AppError("No valid profile fields provided to update", 400));
  }

  req.validatedProfile = updates;
  return next();
};

export const validatePrivateConversation = (req, _res, next) => {
  const recipientId = req.body?.recipientId || req.body?.participantId || req.body?.userId;
  if (typeof recipientId !== "string" || !recipientId.trim()) {
    return next(new AppError("recipientId is required", 400));
  }
  req.validatedRecipientId = recipientId.trim();
  return next();
};

export const validateCreateGroup = (req, _res, next) => {
  const { name, description = "", memberIds = [] } = req.body || {};

  if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
    return next(new AppError("Group name must be between 2 and 80 characters", 400));
  }

  if (typeof description !== "string" || description.trim().length > 300) {
    return next(new AppError("Group description cannot exceed 300 characters", 400));
  }

  if (!Array.isArray(memberIds)) {
    return next(new AppError("memberIds must be an array", 400));
  }

  req.validatedGroup = {
    name: name.trim(),
    description: description.trim(),
    memberIds,
  };
  return next();
};

export const validateGroupUpdate = (req, _res, next) => {
  const { name, description, avatar } = req.body || {};
  const updates = {};

  if (name !== undefined) {
    if (typeof name !== "string" || name.trim().length < 2 || name.trim().length > 80) {
      return next(new AppError("Group name must be between 2 and 80 characters", 400));
    }
    updates.name = name.trim();
  }

  if (description !== undefined) {
    if (typeof description !== "string" || description.trim().length > 300) {
      return next(new AppError("Group description cannot exceed 300 characters", 400));
    }
    updates.description = description.trim();
  }

  if (avatar !== undefined) {
    if (typeof avatar === "string") {
      const trimmedUrl = avatar.trim();
      if (trimmedUrl && !/^https?:\/\/\S+$/i.test(trimmedUrl)) {
        return next(new AppError("Group avatar must be a valid HTTP(S) URL", 400));
      }
      updates.avatar = { url: trimmedUrl, publicId: "" };
    } else if (avatar && typeof avatar === "object" && !Array.isArray(avatar)) {
      const rawUrl = typeof avatar.url === "string" ? avatar.url.trim() : "";
      if (rawUrl && !/^https?:\/\/\S+$/i.test(rawUrl)) {
        return next(new AppError("Group avatar URL must be a valid HTTP(S) URL", 400));
      }
      updates.avatar = {
        url: rawUrl,
        publicId: typeof avatar.publicId === "string" ? avatar.publicId.trim() : "",
      };
    } else {
      return next(new AppError("Invalid group avatar payload", 400));
    }
  }

  if (Object.keys(updates).length === 0) {
    return next(new AppError("No group fields provided to update", 400));
  }

  req.validatedGroupUpdate = updates;
  return next();
};

export const validateAddMembers = (req, _res, next) => {
  const { memberIds, userId } = req.body || {};
  const list = Array.isArray(memberIds)
    ? memberIds
    : typeof userId === "string" && userId.trim()
      ? [userId.trim()]
      : null;

  if (!list || list.length === 0) {
    return next(new AppError("At least one memberId is required", 400));
  }

  req.validatedMemberIds = list;
  return next();
};

export const validateAdminUpdate = (req, _res, next) => {
  const { isAdmin, action } = req.body || {};

  if (typeof isAdmin === "boolean") {
    req.validatedMakeAdmin = isAdmin;
    return next();
  }

  if (action === "promote" || action === "demote") {
    req.validatedMakeAdmin = action === "promote";
    return next();
  }

  return next(new AppError("Provide isAdmin (boolean) or action ('promote' | 'demote')", 400));
};

export const validateMessageBody = (req, _res, next) => {
  const { content, replyToId, clientTempId, isEncrypted = false, iv = null } = req.body || {};

  const encryptedFlag = Boolean(isEncrypted);
  if (typeof content !== "string") {
    return next(new AppError("Message content must be a string", 400));
  }

  if (encryptedFlag) {
    if (content.length === 0) {
      return next(new AppError("Encrypted message content cannot be empty", 400));
    }
    if (content.length > 8000) {
      return next(new AppError("Encrypted message payload exceeds maximum size", 400));
    }
    if (typeof iv !== "string" || iv.trim().length === 0 || iv.trim().length > 128) {
      return next(new AppError("Valid initialization vector (iv) is required", 400));
    }
  } else {
    if (content.trim().length === 0) {
      return next(new AppError("Message content cannot be empty", 400));
    }
    if (content.trim().length > 4000) {
      return next(new AppError("Message cannot exceed 4000 characters", 400));
    }
  }

  if (replyToId !== undefined && replyToId !== null && typeof replyToId !== "string") {
    return next(new AppError("Invalid replyToId", 400));
  }

  const safeClientTempId =
    typeof clientTempId === "string" &&
    clientTempId.trim().length > 0 &&
    clientTempId.trim().length <= 120
      ? clientTempId.trim()
      : null;

  req.validatedMessage = {
    content: encryptedFlag ? content : content.trim(),
    replyToId: replyToId || null,
    clientTempId: safeClientTempId,
    isEncrypted: encryptedFlag,
    iv: encryptedFlag ? iv.trim() : null,
  };
  return next();
};
