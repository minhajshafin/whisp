import mongoose from "mongoose";
import Message from "../models/messageModel.js";
import User from "../models/userModel.js";
import { emitToUser } from "../services/socketService.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const idMatches = (a, b) => a?.toString() === b?.toString();

export const sendMessage = async (req, res) => {
  const { receiverId, content } = req.body || {};
  const senderId = req.user._id;

  if (!receiverId || typeof receiverId !== "string" || !isValidId(receiverId)) {
    return res.status(400).json({ message: "Valid receiver ID required." });
  }
  if (
    !content ||
    typeof content !== "string" ||
    content.trim().length < 1 ||
    content.trim().length > 1000
  ) {
    return res
      .status(400)
      .json({ message: "Message content must be 1-1000 characters." });
  }

  try {
    const [receiver, sender] = await Promise.all([
      User.findById(receiverId),
      User.findById(senderId),
    ]);
    if (!receiver)
      return res.status(404).json({ message: "Receiver not found" });

    if (
      receiver.blocked.some((id) => idMatches(id, senderId)) ||
      sender.blocked.some((id) => idMatches(id, receiverId))
    ) {
      return res
        .status(403)
        .json({ message: "Messaging is blocked between these users." });
    }

    if (!receiver.friends.some((id) => idMatches(id, senderId))) {
      return res
        .status(403)
        .json({ message: "You can only message your friends" });
    }

    const message = await Message.create({
      sender: senderId,
      receiver: receiverId,
      content: content.trim(),
    });

    emitToUser(receiverId, "message:new", message);
    emitToUser(senderId, "message:new", message);

    res.status(201).json(message);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to send message" });
  }
};

// Get messages between two friends (also marks incoming messages as read)
export const getMessages = async (req, res) => {
  const { friendId } = req.params;
  const userId = req.user._id;

  if (!isValidId(friendId)) {
    return res.status(400).json({ message: "Valid friend ID required." });
  }

  try {
    const [friend, user] = await Promise.all([
      User.findById(friendId),
      User.findById(userId),
    ]);
    if (!friend) return res.status(404).json({ message: "Friend not found" });

    if (
      friend.blocked.some((id) => idMatches(id, userId)) ||
      user.blocked.some((id) => idMatches(id, friendId))
    ) {
      return res
        .status(403)
        .json({ message: "Messaging is blocked between these users." });
    }

    if (!friend.friends.some((id) => idMatches(id, userId))) {
      return res
        .status(403)
        .json({ message: "You are not friends with this user" });
    }

    const now = new Date();
    const [messages, readResult] = await Promise.all([
      Message.find({
        $or: [
          { sender: userId, receiver: friendId },
          { sender: friendId, receiver: userId },
        ],
      }).sort({ createdAt: 1 }),
      Message.updateMany(
        { sender: friendId, receiver: userId, readAt: null },
        { $set: { readAt: now } }
      ),
    ]);

    if (readResult?.modifiedCount > 0) {
      emitToUser(friendId, "message:read", {
        readerId: userId.toString(),
        readAt: now,
      });
      emitToUser(userId, "conversation:read", { friendId });
    }

    res.status(200).json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get messages" });
  }
};

// Get friends list enriched with last message and unread count
export const getConversations = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);
    const user = await User.findById(userId)
      .select("friends blocked")
      .populate("friends", "username avatar");

    if (!user) return res.status(404).json({ message: "User not found" });

    const blockedSet = new Set((user.blocked || []).map((id) => id.toString()));
    const visibleFriends = (user.friends || []).filter(
      (f) => !blockedSet.has(f._id.toString())
    );

    const [lastMessages, unreadRows] = await Promise.all([
      Message.aggregate([
        { $match: { $or: [{ sender: userId }, { receiver: userId }] } },
        { $sort: { createdAt: -1 } },
        {
          $group: {
            _id: {
              $cond: [{ $eq: ["$sender", userId] }, "$receiver", "$sender"],
            },
            content: { $first: "$content" },
            sender: { $first: "$sender" },
            createdAt: { $first: "$createdAt" },
          },
        },
      ]),
      Message.aggregate([
        { $match: { receiver: userId, readAt: null } },
        { $group: { _id: "$sender", count: { $sum: 1 } } },
      ]),
    ]);

    const lastMap = new Map(
      lastMessages.map((row) => [
        row._id.toString(),
        {
          content: row.content,
          sender: row.sender,
          createdAt: row.createdAt,
        },
      ])
    );
    const unreadMap = new Map(
      unreadRows.map((row) => [row._id.toString(), row.count])
    );

    const conversations = visibleFriends
      .map((f) => {
        const fid = f._id.toString();
        return {
          _id: f._id,
          username: f.username,
          avatar: f.avatar || "",
          lastMessage: lastMap.get(fid) || null,
          unreadCount: unreadMap.get(fid) || 0,
        };
      })
      .sort((a, b) => {
        const ta = a.lastMessage?.createdAt
          ? new Date(a.lastMessage.createdAt).getTime()
          : 0;
        const tb = b.lastMessage?.createdAt
          ? new Date(b.lastMessage.createdAt).getTime()
          : 0;
        return tb - ta;
      });

    res.status(200).json(conversations);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to load conversations" });
  }
};

// Get unread DM counts grouped by sender
export const getUnreadCounts = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);
    const rows = await Message.aggregate([
      { $match: { receiver: userId, readAt: null } },
      { $group: { _id: "$sender", count: { $sum: 1 } } },
    ]);

    const byFriend = {};
    let totalUnread = 0;
    for (const row of rows) {
      const fid = row._id?.toString();
      if (fid) {
        byFriend[fid] = row.count;
        totalUnread += row.count;
      }
    }

    res.status(200).json({ totalUnread, byFriend });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get unread counts" });
  }
};

// Explicitly mark a friend's messages as read
export const markConversationRead = async (req, res) => {
  const { friendId } = req.params;
  const userId = req.user._id;

  if (!isValidId(friendId)) {
    return res.status(400).json({ message: "Valid friend ID required." });
  }

  try {
    const now = new Date();
    const result = await Message.updateMany(
      { sender: friendId, receiver: userId, readAt: null },
      { $set: { readAt: now } }
    );

    if (result?.modifiedCount > 0) {
      emitToUser(friendId, "message:read", {
        readerId: userId.toString(),
        readAt: now,
      });
      emitToUser(userId, "conversation:read", { friendId });
    }

    res.status(200).json({ updated: result?.modifiedCount || 0 });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to mark messages read" });
  }
};
