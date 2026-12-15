import User from "../models/User.js";
import { AppError } from "../middleware/errorMiddleware.js";
import { generateUniqueConnectCode } from "../utils/userHelpers.js";

export const ensureUserConnectCode = async (user) => {
  if (!user || user.connectCode) return user;
  user.connectCode = await generateUniqueConnectCode(User);
  await user.save();
  return user;
};

export const registerUser = async ({ name, username, email, password }) => {
  const existingUser = await User.findOne({
    $or: [{ email }, { username }],
  });

  if (existingUser) {
    if (existingUser.email === email) {
      throw new AppError("An account with this email already exists", 409);
    }
    throw new AppError("This username is already taken", 409);
  }

  const connectCode = await generateUniqueConnectCode(User);

  const user = await User.create({
    name,
    username,
    email,
    password,
    connectCode,
    presence: "online",
    lastSeen: new Date(),
  });

  return user;
};

export const authenticateUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  if (user.presence === "offline") {
    user.presence = "online";
  }
  if (!user.connectCode) {
    user.connectCode = await generateUniqueConnectCode(User);
  }
  user.lastSeen = new Date();
  await user.save();

  return user;
};

export const getUserById = async (userId) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }
  return user;
};

export const updateUserProfile = async (userId, updates) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  if (updates.username && updates.username !== user.username) {
    const usernameTaken = await User.findOne({
      username: updates.username,
      _id: { $ne: user._id },
    });
    if (usernameTaken) {
      throw new AppError("This username is already taken", 409);
    }
    user.username = updates.username;
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.bio !== undefined) user.bio = updates.bio;
  if (updates.presence !== undefined) user.presence = updates.presence;

  if (updates.preferences) {
    user.preferences = {
      ...(user.preferences?.toObject?.() ?? user.preferences ?? {}),
      ...updates.preferences,
    };
  }

  user.lastSeen = new Date();
  await user.save();

  return user;
};

export const markUserLoggedOut = async (userId) => {
  if (!userId) return;
  await User.findByIdAndUpdate(userId, {
    presence: "offline",
    lastSeen: new Date(),
  });
};

export const updateUserAvatar = async (userId, avatar) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  user.avatar = {
    url: avatar.url || "",
    publicId: avatar.publicId || "",
  };
  await user.save();

  return user;
};
