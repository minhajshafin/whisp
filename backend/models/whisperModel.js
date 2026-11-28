import mongoose from "mongoose";

const replySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, maxLength: 500 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  editedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

const commentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  text: { type: String, required: true, maxLength: 500 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  replies: [replySchema],
  editedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

const whisperSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  content: { type: String, required: true, maxLength: 280 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  comments: [commentSchema],
  editedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

// Virtual points for whisper
whisperSchema.virtual("points").get(function () {
  return (this.likes?.length || 0) - (this.dislikes?.length || 0);
});

whisperSchema.set("toJSON", { virtuals: true });
whisperSchema.set("toObject", { virtuals: true });

// Helpful indexes for common queries (registered before model compilation)
whisperSchema.index({ createdAt: -1 });
whisperSchema.index({ user: 1, createdAt: -1 });

const Whisper = mongoose.model("Whisper", whisperSchema);
export default Whisper;
