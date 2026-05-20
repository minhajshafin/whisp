import { useState, useContext } from "react";
import { AuthContext } from "@/context/AuthContext";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import {
  ThumbsUp,
  ThumbsDown,
  CornerDownRight,
  Trash2,
  Pencil,
  X,
  Check,
  Send,
} from "lucide-react";
import * as whisperAPI from "@/api/whisperAPI";

export default function CommentSection({
  whisperId,
  comments,
  currentUserId,
  onCommentUpdate,
}) {
  const { user } = useContext(AuthContext);
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Which comment is being replied to: { commentId, username } | null
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Which comment/reply is being edited: { id, type: 'comment'|'reply', commentId?, text } | null
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // ── Helpers ─────────────────────────────────────────────────────────────────

  const notifyUpdate = (updatedComments) => {
    if (onCommentUpdate) onCommentUpdate(updatedComments);
  };

  // ── Comment actions ──────────────────────────────────────────────────────────

  const handleAddComment = async (e) => {
    e.preventDefault();
    const text = newComment.trim();
    if (!text) return;
    setIsSubmitting(true);
    try {
      const res = await whisperAPI.addComment(whisperId, text);
      const added = res.data.comment;
      notifyUpdate([added, ...comments]);
      setNewComment("");
    } catch (err) {
      console.error("Failed to add comment:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await whisperAPI.deleteComment(whisperId, commentId);
      notifyUpdate(comments.filter((c) => c._id !== commentId));
    } catch (err) {
      console.error("Failed to delete comment:", err);
    }
  };

  const handleLikeComment = async (commentId) => {
    try {
      const res = await whisperAPI.likeComment(whisperId, commentId);
      notifyUpdate(
        comments.map((c) =>
          c._id === commentId
            ? {
                ...c,
                likeCount: res.data.likeCount,
                dislikeCount: res.data.dislikeCount,
                points: res.data.points,
              }
            : c
        )
      );
    } catch (err) {
      console.error("Failed to like comment:", err);
    }
  };

  const handleDislikeComment = async (commentId) => {
    try {
      const res = await whisperAPI.dislikeComment(whisperId, commentId);
      notifyUpdate(
        comments.map((c) =>
          c._id === commentId
            ? {
                ...c,
                likeCount: res.data.likeCount,
                dislikeCount: res.data.dislikeCount,
                points: res.data.points,
              }
            : c
        )
      );
    } catch (err) {
      console.error("Failed to dislike comment:", err);
    }
  };

  // ── Reply actions ────────────────────────────────────────────────────────────

  const handleAddReply = async (e) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text || !replyingTo) return;
    setIsSubmittingReply(true);
    try {
      const res = await whisperAPI.addReply(whisperId, replyingTo.commentId, text);
      const added = res.data.reply;
      notifyUpdate(
        comments.map((c) =>
          c._id === replyingTo.commentId
            ? { ...c, replies: [added, ...(c.replies || [])] }
            : c
        )
      );
      setReplyingTo(null);
      setReplyText("");
    } catch (err) {
      console.error("Failed to add reply:", err);
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleDeleteReply = async (commentId, replyId) => {
    try {
      await whisperAPI.deleteReply(whisperId, commentId, replyId);
      notifyUpdate(
        comments.map((c) =>
          c._id === commentId
            ? { ...c, replies: c.replies.filter((r) => r._id !== replyId) }
            : c
        )
      );
    } catch (err) {
      console.error("Failed to delete reply:", err);
    }
  };

  const handleLikeReply = async (commentId, replyId) => {
    try {
      const res = await whisperAPI.likeReply(whisperId, commentId, replyId);
      notifyUpdate(
        comments.map((c) =>
          c._id === commentId
            ? {
                ...c,
                replies: c.replies.map((r) =>
                  r._id === replyId
                    ? {
                        ...r,
                        likeCount: res.data.likeCount,
                        dislikeCount: res.data.dislikeCount,
                        points: res.data.points,
                      }
                    : r
                ),
              }
            : c
        )
      );
    } catch (err) {
      console.error("Failed to like reply:", err);
    }
  };

  const handleDislikeReply = async (commentId, replyId) => {
    try {
      const res = await whisperAPI.dislikeReply(whisperId, commentId, replyId);
      notifyUpdate(
        comments.map((c) =>
          c._id === commentId
            ? {
                ...c,
                replies: c.replies.map((r) =>
                  r._id === replyId
                    ? {
                        ...r,
                        likeCount: res.data.likeCount,
                        dislikeCount: res.data.dislikeCount,
                        points: res.data.points,
                      }
                    : r
                ),
              }
            : c
        )
      );
    } catch (err) {
      console.error("Failed to dislike reply:", err);
    }
  };

  // ── Edit actions ─────────────────────────────────────────────────────────────

  const startEditComment = (comment) => {
    setEditing({ id: comment._id, type: "comment" });
    setEditText(comment.text);
  };

  const startEditReply = (commentId, reply) => {
    setEditing({ id: reply._id, type: "reply", commentId });
    setEditText(reply.text);
  };

  const cancelEdit = () => {
    setEditing(null);
    setEditText("");
  };

  const saveEdit = async () => {
    const text = editText.trim();
    if (!text || !editing) return;
    setIsSavingEdit(true);
    try {
      if (editing.type === "comment") {
        await whisperAPI.editComment(whisperId, editing.id, text);
        notifyUpdate(
          comments.map((c) =>
            c._id === editing.id ? { ...c, text } : c
          )
        );
      } else {
        await whisperAPI.editReply(whisperId, editing.commentId, editing.id, text);
        notifyUpdate(
          comments.map((c) =>
            c._id === editing.commentId
              ? {
                  ...c,
                  replies: c.replies.map((r) =>
                    r._id === editing.id ? { ...r, text } : r
                  ),
                }
              : c
          )
        );
      }
      cancelEdit();
    } catch (err) {
      console.error("Failed to save edit:", err);
    } finally {
      setIsSavingEdit(false);
    }
  };

  // ── Render helpers ───────────────────────────────────────────────────────────

  const Avatar = ({ username, size = "sm" }) => {
    const sizeClass = size === "sm" ? "w-7 h-7 text-xs" : "w-8 h-8 text-sm";
    return (
      <div
        className={`${sizeClass} rounded-full bg-gradient-to-br from-violet-100 to-purple-100 dark:from-violet-950 dark:to-purple-950 flex items-center justify-center text-violet-700 dark:text-violet-300 font-medium ring-1 ring-violet-200 dark:ring-violet-800 flex-shrink-0`}
      >
        {username?.[0]?.toUpperCase() || "?"}
      </div>
    );
  };

  const PointsBadge = ({ points }) => (
    <span
      className={`text-xs font-medium px-1.5 py-0.5 rounded neo-border ${
        points > 0
          ? "text-emerald-600 dark:text-emerald-400"
          : points < 0
          ? "text-red-600 dark:text-red-400"
          : "text-neo-muted"
      }`}
    >
      {points > 0 ? "+" : ""}
      {points ?? 0}
    </span>
  );

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="px-5 pb-5 pt-1 border-t border-dashed border-zinc-200 dark:border-zinc-800 space-y-4 animate-slide-up">
      {/* New comment input */}
      <form onSubmit={handleAddComment} className="flex items-start gap-2 mt-3">
        <Avatar username={user?.username} />
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            className="flex-1 neo-input px-3 py-1.5 text-sm text-neo-primary"
            disabled={isSubmitting}
          />
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting || !newComment.trim()}
            className="h-8 px-3 btn-glass-mono gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </form>

      {/* Comment list */}
      {comments.length === 0 ? (
        <p className="text-xs text-neo-muted text-center py-2">
          No comments yet. Be the first!
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((comment) => {
            const isOwnComment =
              comment.user?._id === currentUserId ||
              comment.user === currentUserId;
            const isEditingThis =
              editing?.type === "comment" && editing.id === comment._id;
            const isReplyingToThis = replyingTo?.commentId === comment._id;

            return (
              <div key={comment._id} className="space-y-2">
                {/* Comment row */}
                <div className="flex items-start gap-2">
                  <Avatar username={comment.user?.username} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-neo-primary">
                        @{comment.user?.username || "unknown"}
                      </span>
                      <span className="text-xs text-neo-muted">
                        {comment.createdAt
                          ? formatDistanceToNow(new Date(comment.createdAt), {
                              addSuffix: true,
                            })
                          : ""}
                      </span>
                    </div>

                    {/* Edit mode */}
                    {isEditingThis ? (
                      <div className="flex gap-2 mt-1">
                        <input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          className="flex-1 neo-input px-2 py-1 text-sm text-neo-primary"
                          autoFocus
                        />
                        <Button
                          size="sm"
                          onClick={saveEdit}
                          disabled={isSavingEdit}
                          className="h-7 w-7 p-0 btn-glass-mono"
                        >
                          <Check className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={cancelEdit}
                          className="h-7 w-7 p-0 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm text-neo-primary mt-0.5">
                        {comment.text}
                      </p>
                    )}

                    {/* Comment actions */}
                    {!isEditingThis && (
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleLikeComment(comment._id)}
                          className="h-6 px-1.5 gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 btn-neo"
                        >
                          <ThumbsUp className="h-3 w-3" />
                          <span className="text-xs">{comment.likeCount ?? 0}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDislikeComment(comment._id)}
                          className="h-6 px-1.5 gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 btn-neo"
                        >
                          <ThumbsDown className="h-3 w-3" />
                          <span className="text-xs">{comment.dislikeCount ?? 0}</span>
                        </Button>
                        <PointsBadge points={comment.points ?? 0} />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() =>
                            setReplyingTo(
                              isReplyingToThis
                                ? null
                                : {
                                    commentId: comment._id,
                                    username: comment.user?.username,
                                  }
                            )
                          }
                          className="h-6 px-1.5 gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-neo-muted text-xs"
                        >
                          <CornerDownRight className="h-3 w-3" />
                          Reply
                        </Button>
                        {isOwnComment && (
                          <>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => startEditComment(comment)}
                              className="h-6 px-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-neo-muted"
                            >
                              <Pencil className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteComment(comment._id)}
                              className="h-6 px-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 text-neo-muted"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Inline reply input */}
                {isReplyingToThis && (
                  <form
                    onSubmit={handleAddReply}
                    className="flex items-center gap-2 ml-9"
                  >
                    <Avatar username={user?.username} size="xs" />
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to @${replyingTo.username}...`}
                      className="flex-1 neo-input px-3 py-1.5 text-sm text-neo-primary"
                      disabled={isSubmittingReply}
                      autoFocus
                    />
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isSubmittingReply || !replyText.trim()}
                      className="h-7 px-2.5 btn-glass-mono gap-1"
                    >
                      <Send className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyText("");
                      }}
                      className="h-7 w-7 p-0 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </form>
                )}

                {/* Replies */}
                {comment.replies?.length > 0 && (
                  <div className="ml-9 space-y-2 border-l-2 border-dashed border-zinc-200 dark:border-zinc-800 pl-3">
                    {comment.replies.map((reply) => {
                      const isOwnReply =
                        reply.user?._id === currentUserId ||
                        reply.user === currentUserId;
                      const isEditingReply =
                        editing?.type === "reply" && editing.id === reply._id;

                      return (
                        <div key={reply._id} className="flex items-start gap-2">
                          <Avatar username={reply.user?.username} />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <span className="text-xs font-semibold text-neo-primary">
                                @{reply.user?.username || "unknown"}
                              </span>
                              <span className="text-xs text-neo-muted">
                                {reply.createdAt
                                  ? formatDistanceToNow(
                                      new Date(reply.createdAt),
                                      { addSuffix: true }
                                    )
                                  : ""}
                              </span>
                            </div>

                            {isEditingReply ? (
                              <div className="flex gap-2 mt-1">
                                <input
                                  type="text"
                                  value={editText}
                                  onChange={(e) => setEditText(e.target.value)}
                                  className="flex-1 neo-input px-2 py-1 text-sm text-neo-primary"
                                  autoFocus
                                />
                                <Button
                                  size="sm"
                                  onClick={saveEdit}
                                  disabled={isSavingEdit}
                                  className="h-7 w-7 p-0 btn-glass-mono"
                                >
                                  <Check className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={cancelEdit}
                                  className="h-7 w-7 p-0 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <p className="text-sm text-neo-primary mt-0.5">
                                {reply.text}
                              </p>
                            )}

                            {!isEditingReply && (
                              <div className="flex items-center gap-1 mt-1">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleLikeReply(comment._id, reply._id)
                                  }
                                  className="h-6 px-1.5 gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 btn-neo"
                                >
                                  <ThumbsUp className="h-3 w-3" />
                                  <span className="text-xs">{reply.likeCount ?? 0}</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleDislikeReply(comment._id, reply._id)
                                  }
                                  className="h-6 px-1.5 gap-1 hover:bg-zinc-100 dark:hover:bg-zinc-900 btn-neo"
                                >
                                  <ThumbsDown className="h-3 w-3" />
                                  <span className="text-xs">{reply.dislikeCount ?? 0}</span>
                                </Button>
                                <PointsBadge points={reply.points ?? 0} />
                                {isOwnReply && (
                                  <>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        startEditReply(comment._id, reply)
                                      }
                                      className="h-6 px-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-neo-muted"
                                    >
                                      <Pencil className="h-3 w-3" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() =>
                                        handleDeleteReply(comment._id, reply._id)
                                      }
                                      className="h-6 px-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 text-neo-muted"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
