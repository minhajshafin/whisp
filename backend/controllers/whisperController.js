import mongoose from "mongoose";
import Whisper from "../models/whisperModel.js";
import User from "../models/userModel.js";
import Notification from "../models/notificationModel.js";
import { createNotification } from "../services/notificationService.js";

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);
const idMatches = (a, b) => a?.toString() === b?.toString();
const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getPagination = (req) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const getAllowedUserIds = (user) => {
  const blockedSet = new Set((user.blocked || []).map((id) => id.toString()));
  const allowed = (user.friends || []).filter(
    (friendId) => !blockedSet.has(friendId.toString())
  );
  allowed.push(user._id);
  return allowed;
};

const canAccessUserWhispers = (viewer, owner) => {
  const viewerId = viewer._id.toString();
  const ownerId = owner._id.toString();
  if (viewerId === ownerId) return true;

  const isFriend = (viewer.friends || []).some((id) => idMatches(id, ownerId));
  const viewerBlockedOwner = (viewer.blocked || []).some((id) =>
    idMatches(id, ownerId)
  );
  const ownerBlockedViewer = (owner.blocked || []).some((id) =>
    idMatches(id, viewerId)
  );

  return isFriend && !viewerBlockedOwner && !ownerBlockedViewer;
};

const populateWhisperQuery = (query) =>
  query
    .populate("user", "username avatar")
    .populate("comments.user", "username avatar")
    .populate("comments.replies.user", "username avatar");

const enrichReply = (reply) => {
  const likes = (reply.likes || []).map((id) => id.toString());
  const dislikes = (reply.dislikes || []).map((id) => id.toString());
  return {
    _id: reply._id,
    text: reply.text,
    user: reply.user,
    likes,
    dislikes,
    likeCount: likes.length,
    dislikeCount: dislikes.length,
    points: likes.length - dislikes.length,
    editedAt: reply.editedAt || null,
    createdAt: reply.createdAt,
  };
};

const enrichComment = (comment) => {
  const likes = (comment.likes || []).map((id) => id.toString());
  const dislikes = (comment.dislikes || []).map((id) => id.toString());
  const replies = (comment.replies || [])
    .map(enrichReply)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return {
    _id: comment._id,
    text: comment.text,
    user: comment.user,
    likes,
    dislikes,
    likeCount: likes.length,
    dislikeCount: dislikes.length,
    points: likes.length - dislikes.length,
    editedAt: comment.editedAt || null,
    createdAt: comment.createdAt,
    replies,
  };
};

export const enrichWhisper = (whisper) => {
  const likes = (whisper.likes || []).map((id) => id.toString());
  const dislikes = (whisper.dislikes || []).map((id) => id.toString());
  const comments = (whisper.comments || [])
    .map(enrichComment)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return {
    _id: whisper._id,
    content: whisper.content,
    user: whisper.user,
    likes,
    dislikes,
    likeCount: likes.length,
    dislikeCount: dislikes.length,
    points: likes.length - dislikes.length,
    editedAt: whisper.editedAt || null,
    createdAt: whisper.createdAt,
    comments,
  };
};

const applyVoteToggle = (target, userId, voteType) => {
  const isLike = voteType === "like";
  const primaryKey = isLike ? "likes" : "dislikes";
  const oppositeKey = isLike ? "dislikes" : "likes";

  target[oppositeKey] = (target[oppositeKey] || []).filter(
    (id) => !idMatches(id, userId)
  );

  const alreadyVoted = (target[primaryKey] || []).some((id) =>
    idMatches(id, userId)
  );
  if (alreadyVoted) {
    target[primaryKey] = target[primaryKey].filter(
      (id) => !idMatches(id, userId)
    );
    return isLike ? "Like removed" : "Dislike removed";
  }

  target[primaryKey].push(userId);
  return isLike ? "Liked" : "Disliked";
};

const buildPaginatedResponse = (items, totalDocs, page, limit) => {
  const totalPages = Math.ceil((totalDocs || 0) / limit) || 1;
  return {
    data: items,
    pagination: {
      page,
      limit,
      totalDocs,
      totalPages,
      hasPrev: page > 1,
      hasNext: page < totalPages,
    },
  };
};

// Shared friend-scoped feed query (used by both /timeline and /)
const fetchFriendFeed = async (req, res) => {
  const viewer = await User.findById(req.user._id).select("friends blocked");
  if (!viewer) return res.status(404).json({ message: "User not found" });

  // Exclude users who blocked the viewer as well
  const blockers = await User.find({
    _id: { $in: viewer.friends },
    blocked: viewer._id,
  }).select("_id");
  const blockerSet = new Set(blockers.map((u) => u._id.toString()));

  const allowedUsers = getAllowedUserIds(viewer).filter(
    (id) => !blockerSet.has(id.toString())
  );

  const wantsPagination = Boolean(req.query.page || req.query.limit);
  const { page, limit, skip } = getPagination(req);
  const sortMode = req.query.sort === "top" ? "top" : "new";
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  const filter = { user: { $in: allowedUsers } };
  if (q) {
    filter.content = { $regex: new RegExp(escapeRegex(q), "i") };
  }

  if (sortMode === "top") {
    const allFeed = await populateWhisperQuery(Whisper.find(filter));
    const sorted = allFeed
      .map(enrichWhisper)
      .sort(
        (a, b) =>
          b.points - a.points || new Date(b.createdAt) - new Date(a.createdAt)
      );

    if (!wantsPagination) return res.status(200).json(sorted);
    const sliced = sorted.slice(skip, skip + limit);
    return res
      .status(200)
      .json(buildPaginatedResponse(sliced, sorted.length, page, limit));
  }

  const [totalDocs, feed] = await Promise.all([
    wantsPagination
      ? Whisper.countDocuments(filter)
      : Promise.resolve(null),
    populateWhisperQuery(
      Whisper.find(filter)
        .sort({ createdAt: -1 })
        .skip(wantsPagination ? skip : 0)
        .limit(wantsPagination ? limit : 0)
    ),
  ]);

  const enrichedFeed = feed.map(enrichWhisper);
  if (!wantsPagination) return res.status(200).json(enrichedFeed);

  return res
    .status(200)
    .json(buildPaginatedResponse(enrichedFeed, totalDocs, page, limit));
};

// Create a new whisper
export const createWhisper = async (req, res) => {
  try {
    const rawContent = req.body?.content;
    if (typeof rawContent !== "string" || !rawContent.trim()) {
      return res.status(400).json({ message: "Content is required" });
    }
    const content = rawContent.trim();
    if (content.length > 280) {
      return res
        .status(400)
        .json({ message: "Whisper cannot exceed 280 characters" });
    }

    const whisper = await Whisper.create({
      user: req.user._id,
      content,
    });

    await whisper.populate("user", "username avatar");
    res.status(201).json(enrichWhisper(whisper));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create whisper" });
  }
};

// Friend-scoped feed alias
export const getWhispers = async (req, res) => {
  try {
    await fetchFriendFeed(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch whispers" });
  }
};

// Timeline feed for logged-in user
export const getTimeline = async (req, res) => {
  try {
    await fetchFriendFeed(req, res);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch timeline" });
  }
};

// Get whispers by a specific user (friends or self only)
export const getWhispersByUser = async (req, res) => {
  const { userId } = req.params;
  if (!isValidId(userId)) {
    return res.status(400).json({ message: "Invalid user ID" });
  }

  try {
    const [viewer, owner] = await Promise.all([
      User.findById(req.user._id).select("friends blocked"),
      User.findById(userId).select("friends blocked"),
    ]);

    if (!owner) return res.status(404).json({ message: "User not found" });

    if (!canAccessUserWhispers(viewer, owner)) {
      return res
        .status(403)
        .json({ message: "Only friends can view this user's whispers" });
    }

    const wantsPagination = Boolean(req.query.page || req.query.limit);
    const { page, limit, skip } = getPagination(req);

    const [totalDocs, whispers] = await Promise.all([
      wantsPagination
        ? Whisper.countDocuments({ user: userId })
        : Promise.resolve(null),
      populateWhisperQuery(
        Whisper.find({ user: userId })
          .sort({ createdAt: -1 })
          .skip(wantsPagination ? skip : 0)
          .limit(wantsPagination ? limit : 0)
      ),
    ]);

    const enriched = whispers.map(enrichWhisper);
    if (!wantsPagination) return res.status(200).json(enriched);

    return res
      .status(200)
      .json(buildPaginatedResponse(enriched, totalDocs, page, limit));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch user whispers" });
  }
};

// Get a single whisper by ID (friends or self only)
export const getWhisperById = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ message: "Invalid whisper ID" });
  }

  try {
    const whisper = await populateWhisperQuery(Whisper.findById(id));
    if (!whisper) return res.status(404).json({ message: "Whisper not found" });

    const [viewer, owner] = await Promise.all([
      User.findById(req.user._id).select("friends blocked"),
      User.findById(whisper.user._id).select("blocked"),
    ]);

    if (!owner || !canAccessUserWhispers(viewer, owner)) {
      return res
        .status(403)
        .json({ message: "Not authorized to view this whisper" });
    }

    return res.status(200).json(enrichWhisper(whisper));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to fetch whisper" });
  }
};

// Edit own whisper
export const updateWhisper = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ message: "Invalid whisper ID" });
  }

  try {
    const rawContent = req.body?.content;
    if (typeof rawContent !== "string" || !rawContent.trim()) {
      return res.status(400).json({ message: "Content is required" });
    }
    const content = rawContent.trim();
    if (content.length > 280) {
      return res
        .status(400)
        .json({ message: "Whisper cannot exceed 280 characters" });
    }

    const whisper = await Whisper.findById(id);
    if (!whisper) return res.status(404).json({ message: "Whisper not found" });

    if (!idMatches(whisper.user, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this whisper" });
    }

    whisper.content = content;
    whisper.editedAt = new Date();
    await whisper.save();

    const populated = await populateWhisperQuery(Whisper.findById(whisper._id));
    return res.status(200).json(enrichWhisper(populated));
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to update whisper" });
  }
};

// Delete own whisper
export const deleteWhisper = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res.status(400).json({ message: "Invalid whisper ID" });
  }

  try {
    const whisper = await Whisper.findById(id);
    if (!whisper) return res.status(404).json({ message: "Whisper not found" });

    if (!idMatches(whisper.user, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this whisper" });
    }

    await Promise.all([
      whisper.deleteOne(),
      Notification.deleteMany({ whisper: whisper._id }),
    ]);
    return res.status(200).json({ message: "Whisper deleted" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to delete whisper" });
  }
};

// Shared helper to load a whisper and authorize friend/self interaction
const loadAuthorizedWhisper = async (whisperId, viewerId) => {
  if (!isValidId(whisperId)) {
    return { status: 400, message: "Invalid whisper ID" };
  }
  const whisper = await Whisper.findById(whisperId);
  if (!whisper) {
    return { status: 404, message: "Whisper not found" };
  }
  const [viewer, owner] = await Promise.all([
    User.findById(viewerId).select("friends blocked"),
    User.findById(whisper.user).select("blocked"),
  ]);
  if (!owner || !canAccessUserWhispers(viewer, owner)) {
    return {
      status: 403,
      message: "Not authorized to interact with this whisper",
    };
  }
  return { whisper };
};

const handleWhisperVote = async (req, res, voteType) => {
  try {
    const { whisper, status, message } = await loadAuthorizedWhisper(
      req.params.id,
      req.user._id
    );
    if (!whisper) return res.status(status).json({ message });

    const toggleMsg = applyVoteToggle(whisper, req.user._id, voteType);
    await whisper.save();

    if (toggleMsg === "Liked") {
      await createNotification({
        recipientId: whisper.user,
        actorId: req.user._id,
        type: "whisper_like",
        whisperId: whisper._id,
        message: whisper.content,
      });
    }

    const likeCount = whisper.likes.length;
    const dislikeCount = whisper.dislikes.length;
    return res.status(200).json({
      message: toggleMsg,
      likeCount,
      dislikeCount,
      points: likeCount - dislikeCount,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to ${voteType} whisper` });
  }
};

export const likeWhisper = (req, res) => handleWhisperVote(req, res, "like");
export const dislikeWhisper = (req, res) =>
  handleWhisperVote(req, res, "dislike");

// Add a comment
export const addComment = async (req, res) => {
  try {
    const { whisper, status, message } = await loadAuthorizedWhisper(
      req.params.id,
      req.user._id
    );
    if (!whisper) return res.status(status).json({ message });

    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res.status(400).json({ message: "Comment text is required" });
    }
    if (text.length > 500) {
      return res
        .status(400)
        .json({ message: "Comment cannot exceed 500 characters" });
    }

    whisper.comments.push({ user: req.user._id, text });
    await whisper.save();

    const commentIndex = whisper.comments.length - 1;
    await whisper.populate(`comments.${commentIndex}.user`, "username avatar");
    const addedComment = whisper.comments[commentIndex];

    await createNotification({
      recipientId: whisper.user?._id || whisper.user,
      actorId: req.user._id,
      type: "comment",
      whisperId: whisper._id,
      message: text,
    });

    res.status(201).json({
      message: "Comment added",
      comment: enrichComment(addedComment),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to add comment" });
  }
};

// Reply to a comment
export const replyToComment = async (req, res) => {
  if (!isValidId(req.params.commentId)) {
    return res.status(400).json({ message: "Invalid comment ID" });
  }

  try {
    const { whisper, status, message } = await loadAuthorizedWhisper(
      req.params.id,
      req.user._id
    );
    if (!whisper) return res.status(status).json({ message });

    const comment = whisper.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res.status(400).json({ message: "Reply text is required" });
    }
    if (text.length > 500) {
      return res
        .status(400)
        .json({ message: "Reply cannot exceed 500 characters" });
    }

    comment.replies.push({ user: req.user._id, text });
    await whisper.save();

    const commentIdx = whisper.comments.findIndex((c) =>
      c._id.equals(comment._id)
    );
    const replyIdx = comment.replies.length - 1;
    await whisper.populate(
      `comments.${commentIdx}.replies.${replyIdx}.user`,
      "username avatar"
    );
    const addedReply = comment.replies[replyIdx];

    const commentOwnerId = comment.user?._id || comment.user;
    const whisperOwnerId = whisper.user?._id || whisper.user;

    await createNotification({
      recipientId: commentOwnerId,
      actorId: req.user._id,
      type: "reply",
      whisperId: whisper._id,
      message: text,
    });

    if (
      !idMatches(whisperOwnerId, commentOwnerId) &&
      !idMatches(whisperOwnerId, req.user._id)
    ) {
      await createNotification({
        recipientId: whisperOwnerId,
        actorId: req.user._id,
        type: "reply",
        whisperId: whisper._id,
        message: text,
      });
    }

    res.status(201).json({
      message: "Reply added",
      reply: enrichReply(addedReply),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to add reply" });
  }
};

// Edit a comment
export const editComment = async (req, res) => {
  if (!isValidId(req.params.id) || !isValidId(req.params.commentId)) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res.status(400).json({ message: "Comment text is required" });
    }
    if (text.length > 500) {
      return res
        .status(400)
        .json({ message: "Comment cannot exceed 500 characters" });
    }

    const whisper = await Whisper.findById(req.params.id);
    if (!whisper) return res.status(404).json({ message: "Whisper not found" });

    const comment = whisper.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    if (!idMatches(comment.user, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this comment" });
    }

    comment.text = text;
    comment.editedAt = new Date();
    await whisper.save();

    res.status(200).json({
      message: "Comment updated",
      text: comment.text,
      editedAt: comment.editedAt,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to edit comment" });
  }
};

// Delete a comment (author or whisper owner)
export const deleteComment = async (req, res) => {
  if (!isValidId(req.params.id) || !isValidId(req.params.commentId)) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  try {
    const whisper = await Whisper.findById(req.params.id);
    if (!whisper) return res.status(404).json({ message: "Whisper not found" });

    const comment = whisper.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    if (
      !idMatches(comment.user, req.user._id) &&
      !idMatches(whisper.user, req.user._id)
    ) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this comment" });
    }

    comment.deleteOne();
    await whisper.save();

    res.status(200).json({ message: "Comment deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete comment" });
  }
};

// Edit a reply
export const editReply = async (req, res) => {
  if (
    !isValidId(req.params.id) ||
    !isValidId(req.params.commentId) ||
    !isValidId(req.params.replyId)
  ) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  try {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!text) {
      return res.status(400).json({ message: "Reply text is required" });
    }
    if (text.length > 500) {
      return res
        .status(400)
        .json({ message: "Reply cannot exceed 500 characters" });
    }

    const whisper = await Whisper.findById(req.params.id);
    if (!whisper) return res.status(404).json({ message: "Whisper not found" });

    const comment = whisper.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const reply = comment.replies.id(req.params.replyId);
    if (!reply) return res.status(404).json({ message: "Reply not found" });

    if (!idMatches(reply.user, req.user._id)) {
      return res
        .status(403)
        .json({ message: "Not authorized to edit this reply" });
    }

    reply.text = text;
    reply.editedAt = new Date();
    await whisper.save();

    res.status(200).json({
      message: "Reply updated",
      text: reply.text,
      editedAt: reply.editedAt,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to edit reply" });
  }
};

// Delete a reply (author or whisper owner)
export const deleteReply = async (req, res) => {
  if (
    !isValidId(req.params.id) ||
    !isValidId(req.params.commentId) ||
    !isValidId(req.params.replyId)
  ) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  try {
    const whisper = await Whisper.findById(req.params.id);
    if (!whisper) return res.status(404).json({ message: "Whisper not found" });

    const comment = whisper.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const reply = comment.replies.id(req.params.replyId);
    if (!reply) return res.status(404).json({ message: "Reply not found" });

    if (
      !idMatches(reply.user, req.user._id) &&
      !idMatches(whisper.user, req.user._id)
    ) {
      return res
        .status(403)
        .json({ message: "Not authorized to delete this reply" });
    }

    reply.deleteOne();
    await whisper.save();

    res.status(200).json({ message: "Reply deleted" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete reply" });
  }
};

const handleCommentVote = async (req, res, voteType) => {
  const { id: whisperId, commentId } = req.params;
  if (!isValidId(commentId)) {
    return res.status(400).json({ message: "Invalid comment ID" });
  }

  try {
    const { whisper, status, message } = await loadAuthorizedWhisper(
      whisperId,
      req.user._id
    );
    if (!whisper) return res.status(status).json({ message });

    const comment = whisper.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const toggleMsg = applyVoteToggle(comment, req.user._id, voteType);
    await whisper.save();

    if (toggleMsg === "Liked") {
      await createNotification({
        recipientId: comment.user,
        actorId: req.user._id,
        type: "comment_like",
        whisperId: whisper._id,
        message: comment.text,
      });
    }

    const likes = comment.likes.map((id) => id.toString());
    const dislikes = comment.dislikes.map((id) => id.toString());
    return res.status(200).json({
      message: toggleMsg,
      likes,
      dislikes,
      likeCount: likes.length,
      dislikeCount: dislikes.length,
      points: likes.length - dislikes.length,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to ${voteType} comment` });
  }
};

export const likeComment = (req, res) => handleCommentVote(req, res, "like");
export const dislikeComment = (req, res) =>
  handleCommentVote(req, res, "dislike");

const handleReplyVote = async (req, res, voteType) => {
  const { id: whisperId, commentId, replyId } = req.params;
  if (!isValidId(commentId) || !isValidId(replyId)) {
    return res.status(400).json({ message: "Invalid ID" });
  }

  try {
    const { whisper, status, message } = await loadAuthorizedWhisper(
      whisperId,
      req.user._id
    );
    if (!whisper) return res.status(status).json({ message });

    const comment = whisper.comments.id(commentId);
    if (!comment) return res.status(404).json({ message: "Comment not found" });

    const reply = comment.replies.id(replyId);
    if (!reply) return res.status(404).json({ message: "Reply not found" });

    const toggleMsg = applyVoteToggle(reply, req.user._id, voteType);
    await whisper.save();

    if (toggleMsg === "Liked") {
      await createNotification({
        recipientId: reply.user,
        actorId: req.user._id,
        type: "reply_like",
        whisperId: whisper._id,
        message: reply.text,
      });
    }

    const likes = reply.likes.map((id) => id.toString());
    const dislikes = reply.dislikes.map((id) => id.toString());
    return res.status(200).json({
      message: toggleMsg,
      likes,
      dislikes,
      likeCount: likes.length,
      dislikeCount: dislikes.length,
      points: likes.length - dislikes.length,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: `Failed to ${voteType} reply` });
  }
};

export const likeReply = (req, res) => handleReplyVote(req, res, "like");
export const dislikeReply = (req, res) => handleReplyVote(req, res, "dislike");
