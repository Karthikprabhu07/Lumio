import { Router } from "express";
import {
  register,
  login,
  getMe,
  logout,
  updateProfile,
  uploadAvatar,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authLimiter } from "../middleware/rateLimitMiddleware.js";
import { uploadAvatarFile } from "../middleware/uploadMiddleware.js";
import {
  validateRegister,
  validateLogin,
  validateProfileUpdate,
} from "../middleware/validateMiddleware.js";

const router = Router();

router.post("/register", authLimiter, validateRegister, register);
router.post("/login", authLimiter, validateLogin, login);
router.get("/me", protect, getMe);
router.post("/logout", logout);
router.put("/profile", protect, validateProfileUpdate, updateProfile);
router.patch("/profile", protect, validateProfileUpdate, updateProfile);
router.post("/avatar", protect, uploadAvatarFile, uploadAvatar);

export default router;
