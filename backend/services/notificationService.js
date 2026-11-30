import Notification from "../models/notificationModel.js";
import { emitToUser } from "./socketService.js";

export const truncateSnippet = (text = "", maxLen = 80) => {
  const clean = String(text || "").trim().replace(/\s+/g, " ");
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
};

export const createNotification = async ({
  recipientId,
  actorId,
  type,
  whisperId = null,
  message = "",
}) => {
  try {
    if (!recipientId || !actorId) return null;
    if (recipientId.toString() === actorId.toString()) return null;

    const notification = await Notification.create({
      recipient: recipientId,
      actor: actorId,
      type,
      whisper: whisperId,
      message: truncateSnippet(message, 160),
    });

    await notification.populate("actor", "username avatar");

    emitToUser(recipientId, "notification:new", notification);
    return notification;
  } catch (err) {
    if (process.env.NODE_ENV !== "test") {
      console.error("Notification creation error:", err?.message || err);
    }
    return null;
  }
};
