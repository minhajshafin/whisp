import express from "express";
import {
  sendMessage,
  getMessages,
  getUnreadCounts,
  markConversationRead,
  getConversations,
} from "../controllers/messageController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.use(protect);

// Specific routes before /:friendId
router.get("/unread", getUnreadCounts);
router.get("/conversations", getConversations);
router.post("/", sendMessage);
router.put("/:friendId/read", markConversationRead);
router.get("/:friendId", getMessages);

export default router;
