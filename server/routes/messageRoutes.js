import { Router } from "express";
import {
  getMessages,
  sendMessage,
  sendAttachmentMessage,
  editMessage,
  removeMessage,
  searchMessages,
} from "../controllers/messageController.js";
import { protect, requireConversationMember } from "../middleware/authMiddleware.js";
import { validateMessageBody } from "../middleware/validateMiddleware.js";
import { uploadChatAttachment } from "../middleware/uploadMiddleware.js";

const router = Router();

router.use(protect);

router.get("/search", searchMessages);
router.get("/:conversationId", getMessages);
router.post("/:conversationId", validateMessageBody, sendMessage);
router.post(
  "/:conversationId/upload",
  requireConversationMember,
  uploadChatAttachment,
  sendAttachmentMessage
);
router.patch("/:messageId", validateMessageBody, editMessage);
router.delete("/:messageId", removeMessage);

export default router;
