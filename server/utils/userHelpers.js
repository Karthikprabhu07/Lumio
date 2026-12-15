import { randomInt } from "node:crypto";
import { AppError } from "../middleware/errorMiddleware.js";

// Unambiguous alphanumeric characters (excludes 0/O and 1/I/L)
const CONNECT_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const CONNECT_CODE_INPUT_REGEX = /^LM-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export const normalizeUsername = (raw = "") =>
  String(raw).trim().replace(/^@+/, "").toLowerCase();

export const normalizeConnectCode = (raw = "") =>
  String(raw || "").trim().toUpperCase();

export const isValidConnectCodeFormat = (code = "") =>
  CONNECT_CODE_INPUT_REGEX.test(normalizeConnectCode(code));

const randomCodeSegment = (length = 4) => {
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += CONNECT_CODE_ALPHABET[randomInt(0, CONNECT_CODE_ALPHABET.length)];
  }
  return out;
};

export const generateUniqueConnectCode = async (UserModel, excludeCode = null) => {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = `LM-${randomCodeSegment(4)}-${randomCodeSegment(4)}`;
    if (excludeCode && candidate === excludeCode) continue;
    const exists = await UserModel.exists({ connectCode: candidate });
    if (!exists) return candidate;
  }
  throw new AppError("Could not allocate a unique connect code, please retry", 500);
};

export const parseAndValidatePublicKeyJwk = (rawPublicKey) => {
  let parsed = rawPublicKey;
  if (typeof rawPublicKey === "string") {
    try {
      parsed = JSON.parse(rawPublicKey);
    } catch {
      throw new AppError("publicKey must be a valid JSON JWK string", 400);
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new AppError("Invalid ECDH public key format", 400);
  }

  if (parsed.d) {
    throw new AppError("Private key parameters cannot be uploaded", 400);
  }

  if (parsed.kty !== "EC" || parsed.crv !== "P-256" || typeof parsed.x !== "string" || typeof parsed.y !== "string") {
    throw new AppError("publicKey must be an ECDH P-256 JWK", 400);
  }

  const canonical = JSON.stringify({
    kty: parsed.kty,
    crv: parsed.crv,
    x: parsed.x,
    y: parsed.y,
    ext: true,
  });

  if (canonical.length > 2048) {
    throw new AppError("publicKey exceeds allowed size", 400);
  }

  return canonical;
};

export const getInitials = (name = "") => {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const toSafeUser = (user) => {
  if (!user) return null;
  const obj = typeof user.toObject === "function" ? user.toObject() : user;

  return {
    id: obj._id.toString(),
    name: obj.name,
    username: obj.username,
    handle: `@${obj.username}`,
    email: obj.email,
    bio: obj.bio || "",
    avatar: {
      url: obj.avatar?.url || "",
      publicId: obj.avatar?.publicId || "",
    },
    initials: getInitials(obj.name),
    presence: obj.presence || "online",
    connectCode: obj.connectCode || "",
    publicKey: obj.publicKey || null,
    preferences: {
      directMessages: obj.preferences?.directMessages ?? true,
      groupInvites: obj.preferences?.groupInvites ?? true,
      soundAlerts: obj.preferences?.soundAlerts ?? false,
      readReceipts: obj.preferences?.readReceipts ?? true,
    },
    lastSeen: obj.lastSeen || null,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

export const toPublicContactProfile = (user) => {
  if (!user) return null;
  const obj = typeof user.toObject === "function" ? user.toObject() : user;
  const id = obj._id.toString();

  return {
    _id: id,
    id,
    name: obj.name,
    username: obj.username,
    handle: `@${obj.username}`,
    initials: getInitials(obj.name),
    avatar: {
      url: obj.avatar?.url || "",
      publicId: obj.avatar?.publicId || "",
    },
    publicKey: obj.publicKey || null,
  };
};
