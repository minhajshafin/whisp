import mongoose from "mongoose";
import Message from "../models/messageModel.js";
import User from "../models/userModel.js";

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

    res.status(201).json(message);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to send message" });
  }
};

// Get messages between two friends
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

    const messages = await Message.find({
      $or: [
        { sender: userId, receiver: friendId },
        { sender: friendId, receiver: userId },
      ],
    }).sort({ createdAt: 1 });

    res.status(200).json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get messages" });
  }
};
