import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  receiver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  content: { type: String, required: true, maxLength: 1000 },
  readAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

messageSchema.index({ receiver: 1, readAt: 1, sender: 1 });
messageSchema.index({ sender: 1, receiver: 1, createdAt: 1 });

const Message = mongoose.model("Message", messageSchema);
export default Message;
