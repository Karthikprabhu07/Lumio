import {
  registerUser,
  authenticateUser,
  getUserById,
  ensureUserConnectCode,
  updateUserProfile,
  markUserLoggedOut,
  updateUserAvatar,
} from "../services/authService.js";
import { uploadAvatarToCloudinary } from "../services/cloudinaryService.js";
import {
  signAuthToken,
  setAuthCookie,
  clearAuthCookie,
  extractTokenFromRequest,
  verifyAuthToken,
} from "../utils/jwt.js";
import { toSafeUser } from "../utils/userHelpers.js";

export const register = async (req, res, next) => {
  try {
    const user = await registerUser(req.validatedBody);
    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: toSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const user = await authenticateUser(req.validatedBody);
    const token = signAuthToken(user._id);
    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: "Signed in successfully",
      token,
      user: toSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const rawUser = req.currentUser || (await getUserById(req.user.id));
    const user = await ensureUserConnectCode(rawUser);

    res.status(200).json({
      success: true,
      user: toSafeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const token = extractTokenFromRequest(req);
    if (token) {
      try {
        const decoded = verifyAuthToken(token);
        if (decoded?.id) {
          await markUserLoggedOut(decoded.id);
        }
      } catch {
        // Ignore invalid/expired token on logout; still clear cookie cleanly.
      }
    }

    clearAuthCookie(res);

    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const updatedUser = await updateUserProfile(req.user.id, req.validatedProfile);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: toSafeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

export const uploadAvatar = async (req, res, next) => {
  try {
    const existingPublicId = req.currentUser?.avatar?.publicId || "";
    const uploaded = await uploadAvatarToCloudinary(req.file, existingPublicId);
    const updatedUser = await updateUserAvatar(req.user.id, uploaded);

    res.status(200).json({
      success: true,
      message: "Avatar updated successfully",
      user: toSafeUser(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};
