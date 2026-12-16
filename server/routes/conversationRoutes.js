import { Router } from "express";
import {
  getConversations,
  getConversationById,
  createPrivateConversation,
  createGroup,
  updateGroup,
  uploadGroupAvatar,
  addMembers,
  removeMember,
  leaveGroup,
  updateMemberAdmin,
  toggleMute,
  markConversationRead,
} from "../controllers/conversationController.js";
import {
  getMessages,
  sendMessage,
  sendAttachmentMessage,
} from "../controllers/messageController.js";
import { protect, requireConversationMember } from "../middleware/authMiddleware.js";
import { uploadAvatarFile, uploadChatAttachment } from "../middleware/uploadMiddleware.js";
import {
  validatePrivateConversation,
  validateCreateGroup,
  validateGroupUpdate,
  validateAddMembers,
  validateAdminUpdate,
  validateMessageBody,
} from "../middleware/validateMiddleware.js";

const router = Router();

router.use(protect);

router.get("/", getConversations);
router.post("/private", validatePrivateConversation, createPrivateConversation);
router.post("/group", validateCreateGroup, createGroup);

router.get("/:conversationId", getConversationById);
router.patch("/:conversationId", validateGroupUpdate, updateGroup);
router.put("/:conversationId/group", validateGroupUpdate, updateGroup);
router.post(
  "/:conversationId/avatar",
  requireConversationMember,
  uploadAvatarFile,
  uploadGroupAvatar
);
router.put(
  "/:conversationId/avatar",
  requireConversationMember,
  uploadAvatarFile,
  uploadGroupAvatar
);
router.post("/:conversationId/read", markConversationRead);
router.patch("/:conversationId/mute", toggleMute);
router.post("/:conversationId/leave", leaveGroup);

router.post("/:conversationId/members", validateAddMembers, addMembers);
router.put("/:conversationId/remove-member", removeMember);
router.delete("/:conversationId/members/:memberId", removeMember);
router.patch("/:conversationId/admins/:memberId", validateAdminUpdate, updateMemberAdmin);

router.get("/:conversationId/messages", getMessages);
router.post("/:conversationId/messages", validateMessageBody, sendMessage);
router.post(
  "/:conversationId/messages/upload",
  requireConversationMember,
  uploadChatAttachment,
  sendAttachmentMessage
);

export default router;
