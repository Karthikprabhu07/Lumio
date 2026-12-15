import { Router } from "express";
import {
  connectByCodeController,
  regenerateCodeController,
  searchUsersController,
  updatePublicKeyController,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import { connectCodeLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();

router.use(protect);
router.get("/", searchUsersController);
router.get("/search", searchUsersController);
router.post("/connect-by-code", connectCodeLimiter, connectByCodeController);
router.post("/regenerate-code", regenerateCodeController);
router.put("/public-key", updatePublicKeyController);

export default router;
