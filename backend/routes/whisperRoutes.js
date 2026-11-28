import express from "express";
import {
  createWhisper,
  getWhispers,
  getWhispersByUser,
  getTimeline,
  getWhisperById,
  updateWhisper,
  deleteWhisper,
  likeWhisper,
  dislikeWhisper,
  addComment,
  replyToComment,
  editComment,
  deleteComment,
  editReply,
  deleteReply,
  likeComment,
  dislikeComment,
  likeReply,
  dislikeReply,
} from "../controllers/whisperController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// All whisper endpoints require authentication (strictly friend-based)
router.use(protect);

// Specific paths before /:id to avoid param conflicts
router.get("/", getWhispers);
router.get("/timeline", getTimeline);
router.get("/user/:userId", getWhispersByUser);
router.post("/", createWhisper);

router.get("/:id", getWhisperById);
router.put("/:id", updateWhisper);
router.delete("/:id", deleteWhisper);
router.post("/:id/like", likeWhisper);
router.post("/:id/dislike", dislikeWhisper);

router.post("/:id/comment", addComment);
router.put("/:id/comment/:commentId", editComment);
router.delete("/:id/comment/:commentId", deleteComment);
router.post("/:id/comment/:commentId/like", likeComment);
router.post("/:id/comment/:commentId/dislike", dislikeComment);

router.post("/:id/comment/:commentId/reply", replyToComment);
router.put("/:id/comment/:commentId/reply/:replyId", editReply);
router.delete("/:id/comment/:commentId/reply/:replyId", deleteReply);
router.post("/:id/comment/:commentId/reply/:replyId/like", likeReply);
router.post("/:id/comment/:commentId/reply/:replyId/dislike", dislikeReply);

export default router;
