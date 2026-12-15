import { Router } from "express";
import { searchUsersController } from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

router.use(protect);
router.get("/", searchUsersController);
router.get("/search", searchUsersController);

export default router;
