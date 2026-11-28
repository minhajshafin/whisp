import express from "express";
import {
  blockUser,
  unblockUser,
  getBlockedUsers,
  getUserProfile,
  updateUserProfile,
  searchUsers,
  searchUserByUsername,
  changePassword,
  deleteMe,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// All user routes require authentication
router.use(protect);

router.get("/search", searchUsers);
router.get("/search/:username", searchUserByUsername);
router.post("/block/:userId", blockUser);
router.post("/unblock/:userId", unblockUser);
router.get("/blocked", getBlockedUsers);
router.put("/me", updateUserProfile);
router.put("/me/password", changePassword);
router.delete("/me", deleteMe);
router.get("/:id", getUserProfile);

export default router;
