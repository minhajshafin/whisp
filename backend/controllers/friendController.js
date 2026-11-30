import mongoose from "mongoose";
import User from "../models/userModel.js";
import Notification from "../models/notificationModel.js";
import { createNotification } from "../services/notificationService.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const idMatches = (a, b) => a?.toString() === b?.toString();

// Send a friend request
export const sendFriendRequest = async (req, res) => {
  const { receiverId } = req.body || {};
  const senderId = req.user._id;

  if (!receiverId || typeof receiverId !== "string" || !isValidId(receiverId)) {
    return res.status(400).json({ message: "Valid receiver ID is required" });
  }

  if (idMatches(senderId, receiverId)) {
    return res.status(400).json({ message: "Cannot send request to yourself" });
  }

  try {
    const [receiver, sender] = await Promise.all([
      User.findById(receiverId),
      User.findById(senderId),
    ]);

    if (!receiver) return res.status(404).json({ message: "User not found" });

    if (receiver.friends.some((id) => idMatches(id, senderId))) {
      return res.status(400).json({ message: "Already friends" });
    }

    if (receiver.friendRequests.some((id) => idMatches(id, senderId))) {
      return res.status(400).json({ message: "Request already sent" });
    }

    if (sender.friendRequests.some((id) => idMatches(id, receiverId))) {
      return res.status(400).json({
        message: "This user already sent you a friend request",
      });
    }

    if (
      receiver.blocked.some((id) => idMatches(id, senderId)) ||
      sender.blocked.some((id) => idMatches(id, receiverId))
    ) {
      return res
        .status(403)
        .json({ message: "Cannot send friend request to this user" });
    }

    receiver.friendRequests.push(senderId);
    await receiver.save();

    await createNotification({
      recipientId: receiverId,
      actorId: senderId,
      type: "friend_request",
      message: "sent you a friend request",
    });

    res.status(200).json({ message: "Friend request sent" });
  } catch (error) {
    console.error("Send friend request error:", error);
    res.status(500).json({ message: "Failed to send request" });
  }
};

// Cancel a sent friend request (by sender)
export const cancelFriendRequest = async (req, res) => {
  const { receiverId } = req.body || {};
  const senderId = req.user._id;

  if (!receiverId || typeof receiverId !== "string" || !isValidId(receiverId)) {
    return res.status(400).json({ message: "Valid receiver ID is required" });
  }

  try {
    const receiver = await User.findById(receiverId);
    if (!receiver) return res.status(404).json({ message: "User not found" });

    const before = receiver.friendRequests.length;
    receiver.friendRequests = receiver.friendRequests.filter(
      (id) => !idMatches(id, senderId)
    );

    if (receiver.friendRequests.length === before) {
      return res.status(400).json({ message: "No pending request to cancel" });
    }

    await receiver.save();
    await Notification.deleteMany({
      recipient: receiverId,
      actor: senderId,
      type: "friend_request",
    });
    res.status(200).json({ message: "Friend request cancelled" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to cancel friend request" });
  }
};

// Accept a friend request
export const acceptFriendRequest = async (req, res) => {
  const { senderId } = req.body || {};
  const receiverId = req.user._id;

  if (!senderId || typeof senderId !== "string" || !isValidId(senderId)) {
    return res.status(400).json({ message: "Valid sender ID is required" });
  }

  try {
    const [receiver, sender] = await Promise.all([
      User.findById(receiverId),
      User.findById(senderId),
    ]);

    if (!receiver) {
      return res.status(404).json({ message: "Receiver not found" });
    }
    if (!sender) {
      return res.status(404).json({ message: "Sender not found" });
    }

    if (!receiver.friendRequests.some((id) => idMatches(id, senderId))) {
      return res.status(400).json({ message: "No request to accept" });
    }

    if (
      receiver.friends.some((id) => idMatches(id, senderId)) ||
      sender.friends.some((id) => idMatches(id, receiverId))
    ) {
      receiver.friendRequests = receiver.friendRequests.filter(
        (id) => !idMatches(id, senderId)
      );
      await receiver.save();
      return res.status(400).json({ message: "Already friends" });
    }

    receiver.friendRequests = receiver.friendRequests.filter(
      (id) => !idMatches(id, senderId)
    );
    receiver.friends.push(senderId);
    sender.friends.push(receiverId);

    await Promise.all([receiver.save(), sender.save()]);

    await createNotification({
      recipientId: senderId,
      actorId: receiverId,
      type: "friend_accepted",
      message: "accepted your friend request",
    });

    res.status(200).json({ message: "Friend request accepted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to accept request" });
  }
};

// Reject a friend request
export const rejectFriendRequest = async (req, res) => {
  const { senderId } = req.body || {};
  const receiverId = req.user._id;

  if (!senderId || typeof senderId !== "string" || !isValidId(senderId)) {
    return res.status(400).json({ message: "Valid sender ID is required" });
  }

  try {
    const receiver = await User.findById(receiverId);

    receiver.friendRequests = receiver.friendRequests.filter(
      (id) => !idMatches(id, senderId)
    );

    await receiver.save();
    res.status(200).json({ message: "Friend request rejected" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to reject request" });
  }
};

// Get friend list
export const getFriends = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "friends",
      "username avatar"
    );

    const blockedIds = new Set((user.blocked || []).map((id) => id.toString()));
    const visibleFriends = (user.friends || []).filter(
      (friend) => !blockedIds.has(friend._id.toString())
    );

    res.status(200).json(visibleFriends);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get friends" });
  }
};

// Get pending incoming friend requests
export const getFriendRequests = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "friendRequests",
      "username avatar"
    );
    res.status(200).json(user.friendRequests || []);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get friend requests" });
  }
};

// Get outgoing friend requests (requests sent by current user)
export const getOutgoingRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const usersWithRequest = await User.find({
      friendRequests: userId,
    }).select("_id username avatar");

    res.status(200).json(usersWithRequest);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get outgoing requests" });
  }
};

// Remove a friend
export const removeFriend = async (req, res) => {
  const userId = req.user._id;
  const { friendId } = req.params;

  if (!isValidId(friendId)) {
    return res.status(400).json({ message: "Invalid friend ID" });
  }

  try {
    const [user, friend] = await Promise.all([
      User.findById(userId),
      User.findById(friendId),
    ]);

    if (!user || !friend) {
      return res.status(404).json({ message: "User not found" });
    }

    user.friends = user.friends.filter((id) => !idMatches(id, friendId));
    friend.friends = friend.friends.filter((id) => !idMatches(id, userId));

    await Promise.all([user.save(), friend.save()]);

    res.status(200).json({ message: "Friend removed successfully" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to remove friend" });
  }
};

// Get mutual friends between logged-in user and a specific user
export const getMutualFriends = async (req, res) => {
  const { friendId } = req.params;
  if (!isValidId(friendId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }

  try {
    const userId = req.user._id;

    const [user, friend] = await Promise.all([
      User.findById(userId)
        .select("friends blocked")
        .populate("friends", "username avatar"),
      User.findById(friendId)
        .select("friends blocked")
        .populate("friends", "username avatar"),
    ]);

    if (!user || !friend) {
      return res.status(404).json({ message: "User not found" });
    }

    if (
      (friend.blocked || []).some((id) => idMatches(id, userId)) ||
      (user.blocked || []).some((id) => idMatches(id, friendId))
    ) {
      return res
        .status(403)
        .json({ message: "Cannot view mutual friends for this user" });
    }

    const userFriendIds = new Set(user.friends.map((f) => f._id.toString()));
    const mutual = friend.friends.filter((f) =>
      userFriendIds.has(f._id.toString())
    );

    res.status(200).json(mutual);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to get mutual friends" });
  }
};
