import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  actor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  type: {
    type: String,
    enum: [
      "friend_request",
      "friend_accepted",
      "whisper_like",
      "comment",
      "reply",
      "comment_like",
      "reply_like",
    ],
    required: true,
  },
  whisper: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Whisper",
    default: null,
  },
  message: { type: String, default: "", maxLength: 200 },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

notificationSchema.index({ recipient: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, read: 1 });

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
