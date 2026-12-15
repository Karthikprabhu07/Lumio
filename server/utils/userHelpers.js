export const normalizeUsername = (raw = "") =>
  String(raw).trim().replace(/^@+/, "").toLowerCase();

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
