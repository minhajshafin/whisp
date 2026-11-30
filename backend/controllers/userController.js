import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import Whisper from "../models/whisperModel.js";
import Message from "../models/messageModel.js";
import Notification from "../models/notificationModel.js";
import TokenBlacklist from "../models/tokenBlacklistModel.js";
import { disconnectUserSockets } from "../services/socketService.js";

const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const isValidAvatarUrl = (url) => {
  if (url === "") return true;
  if (url.length > 500) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

// Block a user
export const blockUser = async (req, res) => {
  const blockerId = req.user._id;
  const { userId } = req.params;

  if (!isValidId(userId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }

  try {
    if (blockerId.toString() === userId) {
      return res.status(400).json({ message: "You cannot block yourself" });
    }

    const [blocker, targetUser] = await Promise.all([
      User.findById(blockerId),
      User.findById(userId),
    ]);

    if (!targetUser) return res.status(404).json({ message: "User not found" });

    if (blocker.blocked.some((id) => id.toString() === userId)) {
      return res.status(400).json({ message: "User already blocked" });
    }

    // Remove each other from friends list
    blocker.friends = blocker.friends.filter((id) => id.toString() !== userId);
    targetUser.friends = targetUser.friends.filter(
      (id) => id.toString() !== blockerId.toString()
    );

    // Remove pending friend requests between the pair
    blocker.friendRequests = blocker.friendRequests.filter(
      (id) => id.toString() !== userId
    );
    targetUser.friendRequests = targetUser.friendRequests.filter(
      (id) => id.toString() !== blockerId.toString()
    );

    blocker.blocked.push(userId);

    await blocker.save();
    await targetUser.save();

    res
      .status(200)
      .json({ message: `User ${targetUser.username} blocked successfully` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to block user" });
  }
};

// Unblock a user
export const unblockUser = async (req, res) => {
  const blockerId = req.user._id;
  const { userId } = req.params;

  if (!isValidId(userId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }

  try {
    const blocker = await User.findById(blockerId);

    if (!blocker.blocked.some((id) => id.toString() === userId)) {
      return res.status(400).json({ message: "User is not blocked" });
    }

    blocker.blocked = blocker.blocked.filter((id) => id.toString() !== userId);
    await blocker.save();

    res.status(200).json({ message: "User unblocked successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to unblock user" });
  }
};

// Get all blocked users for logged-in user
export const getBlockedUsers = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "blocked",
      "username avatar"
    );

    res.status(200).json(user.blocked || []);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get blocked users" });
  }
};

// Get user profile by ID
export const getUserProfile = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }

  try {
    const [user, requester] = await Promise.all([
      User.findById(req.params.id).select(
        "username bio avatar friends friendRequests blocked createdAt"
      ),
      User.findById(req.user._id).select("friends blocked friendRequests"),
    ]);

    if (!user) return res.status(404).json({ message: "User not found" });

    const requesterId = req.user._id.toString();
    const targetId = user._id.toString();
    const isSelf = requesterId === targetId;

    // Hide profile if target user has blocked the requester
    const isBlockedByTarget = (user.blocked || []).some(
      (b) => b.toString() === requesterId
    );
    if (!isSelf && isBlockedByTarget) {
      return res.status(403).json({ message: "You cannot view this profile" });
    }

    const whisperCount = await Whisper.countDocuments({ user: user._id });

    const requesterFriendIds = new Set(
      (requester.friends || []).map((f) => f.toString())
    );
    const userFriendIds = new Set(
      (user.friends || []).map((f) => f.toString())
    );

    const isFriend = requesterFriendIds.has(targetId);
    const hasIncomingRequest = (requester.friendRequests || []).some(
      (f) => f.toString() === targetId
    );
    const hasSentRequest = (user.friendRequests || []).some(
      (f) => f.toString() === requesterId
    );
    const isBlocked = (requester.blocked || []).some(
      (b) => b.toString() === targetId
    );

    let mutualCount = 0;
    if (!isSelf) {
      mutualCount = Array.from(userFriendIds).filter((id) =>
        requesterFriendIds.has(id)
      ).length;
    }

    res.status(200).json({
      _id: user._id,
      username: user.username,
      bio: user.bio,
      avatar: user.avatar,
      friendCount: user.friends.length,
      whisperCount,
      mutualFriendsWithRequester: mutualCount,
      createdAt: user.createdAt,
      relationship: {
        isSelf,
        isFriend,
        hasSentRequest,
        hasIncomingRequest,
        isBlocked,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch profile" });
  }
};

// Update user profile
export const updateUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const { username, bio, avatar } = req.body || {};

    if (username !== undefined) {
      if (typeof username !== "string") {
        return res.status(400).json({ message: "Invalid username" });
      }
      const trimmed = username.trim();
      if (trimmed.length < 3 || trimmed.length > 32) {
        return res
          .status(400)
          .json({ message: "Username must be 3-32 characters." });
      }
      const existing = await User.findOne({
        _id: { $ne: user._id },
        username: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, "i") },
      });
      if (existing) {
        return res.status(400).json({ message: "Username already taken" });
      }
      user.username = trimmed;
    }

    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.trim().length > 160) {
        return res
          .status(400)
          .json({ message: "Bio must be 160 characters or less." });
      }
      user.bio = bio.trim();
    }

    if (avatar !== undefined) {
      if (typeof avatar !== "string") {
        return res.status(400).json({ message: "Invalid avatar URL" });
      }
      const trimmedAvatar = avatar.trim();
      if (!isValidAvatarUrl(trimmedAvatar)) {
        return res
          .status(400)
          .json({ message: "Avatar must be a valid http(s) URL or empty." });
      }
      user.avatar = trimmedAvatar;
    }

    await user.save();

    res.status(200).json({
      _id: user._id,
      username: user.username,
      email: user.email,
      bio: user.bio,
      avatar: user.avatar,
      friendCount: user.friends.length,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({ message: "Username already taken" });
    }
    console.error(error);
    res.status(500).json({ message: "Failed to update profile" });
  }
};

// Partial username search (GET /api/users/search?q=...)
export const searchUsers = async (req, res) => {
  try {
    const q = typeof req.query?.q === "string" ? req.query.q.trim() : "";
    if (!q) {
      return res.status(400).json({ message: "Search query is required" });
    }

    const currentUser = await User.findById(req.user._id).select("blocked");
    const excludedIds = [req.user._id, ...(currentUser?.blocked || [])];

    const users = await User.find({
      _id: { $nin: excludedIds },
      blocked: { $ne: req.user._id },
      username: { $regex: new RegExp(escapeRegex(q), "i") },
    })
      .select("_id username avatar")
      .limit(10);

    res.status(200).json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to search users" });
  }
};

// Exact case-insensitive username lookup (GET /api/users/search/:username)
export const searchUserByUsername = async (req, res) => {
  try {
    const username =
      typeof req.params?.username === "string"
        ? req.params.username.trim()
        : "";

    if (!username) {
      return res.status(400).json({ message: "Username is required" });
    }

    const currentUser = await User.findById(req.user._id).select("blocked");
    const excludedIds = currentUser?.blocked || [];

    const user = await User.findOne({
      _id: { $nin: excludedIds },
      blocked: { $ne: req.user._id },
      username: { $regex: new RegExp(`^${escapeRegex(username)}$`, "i") },
    }).select("_id username avatar");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      _id: user._id,
      username: user.username,
      avatar: user.avatar || "",
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to search user" });
  }
};

// Change password for the authenticated user
export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (
      !currentPassword ||
      typeof currentPassword !== "string" ||
      currentPassword.length < 6 ||
      currentPassword.length > 64
    ) {
      return res
        .status(400)
        .json({ message: "Current password must be 6-64 characters." });
    }

    if (
      !newPassword ||
      typeof newPassword !== "string" ||
      newPassword.length < 6 ||
      newPassword.length > 64
    ) {
      return res
        .status(400)
        .json({ message: "New password must be 6-64 characters." });
    }

    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    if (currentPassword === newPassword) {
      return res
        .status(400)
        .json({ message: "New password must be different from current" });
    }

    user.password = newPassword;
    await user.save();
    disconnectUserSockets(user._id);

    try {
      const authHeader = req.headers.authorization || "";
      const token = authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;
      if (token) {
        const decoded = jwt.decode(token);
        const expiresAt = decoded?.exp
          ? new Date(decoded.exp * 1000)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await TokenBlacklist.create({ token, expiresAt });
      }
    } catch (blErr) {
      if (blErr?.code !== 11000) {
        console.warn("Token blacklist note:", blErr?.message || blErr);
      }
    }

    return res
      .status(200)
      .json({ message: "Password changed successfully", requireReauth: true });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({ message: "Failed to change password" });
  }
};

// Delete the authenticated user's account and clean up references
export const deleteMe = async (req, res) => {
  try {
    const userId = req.user._id;

    // Pull userId from other users' arrays and other whispers' reactions/comments/replies
    await Promise.all([
      User.updateMany({ friends: userId }, { $pull: { friends: userId } }),
      User.updateMany(
        { friendRequests: userId },
        { $pull: { friendRequests: userId } }
      ),
      User.updateMany({ blocked: userId }, { $pull: { blocked: userId } }),
      Whisper.deleteMany({ user: userId }),
      Message.deleteMany({ $or: [{ sender: userId }, { receiver: userId }] }),
      Notification.deleteMany({
        $or: [{ recipient: userId }, { actor: userId }],
      }),
      Whisper.updateMany(
        {},
        {
          $pull: {
            likes: userId,
            dislikes: userId,
            comments: { user: userId },
          },
        }
      ),
      Whisper.updateMany(
        { "comments.replies.user": userId },
        { $pull: { "comments.$[].replies": { user: userId } } }
      ),
      Whisper.updateMany(
        {},
        {
          $pull: {
            "comments.$[].likes": userId,
            "comments.$[].dislikes": userId,
            "comments.$[].replies.$[].likes": userId,
            "comments.$[].replies.$[].dislikes": userId,
          },
        }
      ),
    ]);

    await User.findByIdAndDelete(userId);
    disconnectUserSockets(userId);

    // Blacklist current token so it cannot be reused
    try {
      const authHeader = req.headers.authorization || "";
      const token = authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;
      if (token) {
        const decoded = jwt.decode(token);
        const expiresAt = decoded?.exp
          ? new Date(decoded.exp * 1000)
          : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
        await TokenBlacklist.create({ token, expiresAt });
      }
    } catch (blErr) {
      if (blErr?.code !== 11000) {
        console.warn("Token blacklist note:", blErr?.message || blErr);
      }
    }

    return res.status(200).json({ message: "Account deleted successfully" });
  } catch (error) {
    console.error("Delete account error:", error);
    return res.status(500).json({ message: "Failed to delete account" });
  }
};
