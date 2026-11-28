import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import UserAvatar from "@/components/UserAvatar";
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
  whisperOwnerId,
  comments,
  currentUserId,
  onCommentUpdate,
}) {
  const { user } = useAuth();
  const [newComment, setNewComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Which comment is being replied to: { commentId, username } | null
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Which comment/reply is being edited: { id, type: 'comment'|'reply', commentId?, text } | null
  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const isWhisperOwner =
    whisperOwnerId?.toString() === currentUserId?.toString();

  const notifyUpdate = (updatedComments) => {
    if (onCommentUpdate) onCommentUpdate(updatedComments);
  };

  // ── Comment actions ──────────────────────────────────────────────────────────

  const handleAddComment = async (e) => {
    e.preventDefault();
    const text = newComment.trim();
    if (!text) return;
    setError("");
    setIsSubmitting(true);
    try {
      const res = await whisperAPI.addComment(whisperId, text);
      const added = res.data.comment;
      notifyUpdate([added, ...comments]);
      setNewComment("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add comment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    setError("");
    try {
      await whisperAPI.deleteComment(whisperId, commentId);
      notifyUpdate(comments.filter((c) => c._id !== commentId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete comment");
    }
  };

  const handleLikeComment = async (commentId) => {
    setError("");
    try {
      const res = await whisperAPI.likeComment(whisperId, commentId);
      notifyUpdate(
        comments.map((c) =>
          c._id === commentId
            ? {
                ...c,
                likes: res.data.likes,
                dislikes: res.data.dislikes,
                likeCount: res.data.likeCount,
                dislikeCount: res.data.dislikeCount,
                points: res.data.points,
              }
            : c
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to like comment");
    }
  };

  const handleDislikeComment = async (commentId) => {
    setError("");
    try {
      const res = await whisperAPI.dislikeComment(whisperId, commentId);
      notifyUpdate(
        comments.map((c) =>
          c._id === commentId
            ? {
                ...c,
                likes: res.data.likes,
                dislikes: res.data.dislikes,
                likeCount: res.data.likeCount,
                dislikeCount: res.data.dislikeCount,
                points: res.data.points,
              }
            : c
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to dislike comment");
    }
  };

  // ── Reply actions ────────────────────────────────────────────────────────────

  const handleAddReply = async (e) => {
    e.preventDefault();
    const text = replyText.trim();
    if (!text || !replyingTo) return;
    setError("");
    setIsSubmittingReply(true);
    try {
      const res = await whisperAPI.addReply(
        whisperId,
        replyingTo.commentId,
        text
      );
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
      setError(err.response?.data?.message || "Failed to add reply");
    } finally {
      setIsSubmittingReply(false);
    }
  };

  const handleDeleteReply = async (commentId, replyId) => {
    setError("");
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
      setError(err.response?.data?.message || "Failed to delete reply");
    }
  };

  const handleLikeReply = async (commentId, replyId) => {
    setError("");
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
                        likes: res.data.likes,
                        dislikes: res.data.dislikes,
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
      setError(err.response?.data?.message || "Failed to like reply");
    }
  };

  const handleDislikeReply = async (commentId, replyId) => {
    setError("");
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
                        likes: res.data.likes,
                        dislikes: res.data.dislikes,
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
      setError(err.response?.data?.message || "Failed to dislike reply");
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
    setError("");
    setIsSavingEdit(true);
    try {
      if (editing.type === "comment") {
        const res = await whisperAPI.editComment(whisperId, editing.id, text);
        notifyUpdate(
          comments.map((c) =>
            c._id === editing.id
              ? { ...c, text, editedAt: res.data.editedAt }
              : c
          )
        );
      } else {
        const res = await whisperAPI.editReply(
          whisperId,
          editing.commentId,
          editing.id,
          text
        );
        notifyUpdate(
          comments.map((c) =>
            c._id === editing.commentId
              ? {
                  ...c,
                  replies: c.replies.map((r) =>
                    r._id === editing.id
                      ? { ...r, text, editedAt: res.data.editedAt }
                      : r
                  ),
                }
              : c
          )
        );
      }
      cancelEdit();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save edit");
    } finally {
      setIsSavingEdit(false);
    }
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

  return (
    <div className="px-5 pb-5 pt-1 border-t border-dashed border-zinc-200 dark:border-zinc-800 space-y-4 animate-slide-up">
      {error && (
        <Alert variant="destructive" className="mt-3 py-2 text-xs">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* New comment input */}
      <form onSubmit={handleAddComment} className="flex items-start gap-2 mt-3">
        <UserAvatar username={user?.username} avatar={user?.avatar} size="sm" />
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            maxLength={500}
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
            const commentAuthorId = comment.user?._id || comment.user;
            const isOwnComment =
              commentAuthorId?.toString() === currentUserId?.toString();
            const canDeleteComment = isOwnComment || isWhisperOwner;
            const hasLikedComment = comment.likes?.includes(currentUserId);
            const hasDislikedComment =
              comment.dislikes?.includes(currentUserId);
            const isEditingThis =
              editing?.type === "comment" && editing.id === comment._id;
            const isReplyingToThis = replyingTo?.commentId === comment._id;

            return (
              <div key={comment._id} className="space-y-2">
                <div className="flex items-start gap-2">
                  <UserAvatar
                    username={comment.user?.username}
                    avatar={comment.user?.avatar}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <Link
                        to={`/profile/${commentAuthorId}`}
                        className="text-xs font-semibold text-neo-primary hover:underline"
                      >
                        @{comment.user?.username || "unknown"}
                      </Link>
                      <span className="text-xs text-neo-muted">
                        {comment.createdAt
                          ? formatDistanceToNow(new Date(comment.createdAt), {
                              addSuffix: true,
                            })
                          : ""}
                      </span>
                      {comment.editedAt && (
                        <span className="text-[11px] text-neo-muted">
                          (edited)
                        </span>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="flex gap-2 mt-1">
                        <input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          maxLength={500}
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

                    {!isEditingThis && (
                      <div className="flex items-center gap-1 mt-1 flex-wrap">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleLikeComment(comment._id)}
                          className={`h-6 px-1.5 gap-1 btn-neo ${
                            hasLikedComment
                              ? "bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400"
                              : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                          }`}
                        >
                          <ThumbsUp
                            className={`h-3 w-3 ${
                              hasLikedComment ? "fill-current" : ""
                            }`}
                          />
                          <span className="text-xs">
                            {comment.likeCount ?? 0}
                          </span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDislikeComment(comment._id)}
                          className={`h-6 px-1.5 gap-1 btn-neo ${
                            hasDislikedComment
                              ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"
                              : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                          }`}
                        >
                          <ThumbsDown
                            className={`h-3 w-3 ${
                              hasDislikedComment ? "fill-current" : ""
                            }`}
                          />
                          <span className="text-xs">
                            {comment.dislikeCount ?? 0}
                          </span>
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
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEditComment(comment)}
                            className="h-6 px-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-neo-muted"
                          >
                            <Pencil className="h-3 w-3" />
                          </Button>
                        )}
                        {canDeleteComment && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteComment(comment._id)}
                            className="h-6 px-1.5 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 text-neo-muted"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {isReplyingToThis && (
                  <form
                    onSubmit={handleAddReply}
                    className="flex items-center gap-2 ml-9"
                  >
                    <UserAvatar
                      username={user?.username}
                      avatar={user?.avatar}
                      size="xs"
                    />
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to @${replyingTo.username}...`}
                      maxLength={500}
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

                {comment.replies?.length > 0 && (
                  <div className="ml-9 space-y-2 border-l-2 border-dashed border-zinc-200 dark:border-zinc-800 pl-3">
                    {comment.replies.map((reply) => {
                      const replyAuthorId = reply.user?._id || reply.user;
                      const isOwnReply =
                        replyAuthorId?.toString() === currentUserId?.toString();
                      const canDeleteReply = isOwnReply || isWhisperOwner;
                      const hasLikedReply =
                        reply.likes?.includes(currentUserId);
                      const hasDislikedReply =
                        reply.dislikes?.includes(currentUserId);
                      const isEditingReply =
                        editing?.type === "reply" && editing.id === reply._id;

                      return (
                        <div key={reply._id} className="flex items-start gap-2">
                          <UserAvatar
                            username={reply.user?.username}
                            avatar={reply.user?.avatar}
                            size="xs"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <Link
                                to={`/profile/${replyAuthorId}`}
                                className="text-xs font-semibold text-neo-primary hover:underline"
                              >
                                @{reply.user?.username || "unknown"}
                              </Link>
                              <span className="text-xs text-neo-muted">
                                {reply.createdAt
                                  ? formatDistanceToNow(
                                      new Date(reply.createdAt),
                                      { addSuffix: true }
                                    )
                                  : ""}
                              </span>
                              {reply.editedAt && (
                                <span className="text-[11px] text-neo-muted">
                                  (edited)
                                </span>
                              )}
                            </div>

                            {isEditingReply ? (
                              <div className="flex gap-2 mt-1">
                                <input
                                  type="text"
                                  value={editText}
                                  onChange={(e) => setEditText(e.target.value)}
                                  maxLength={500}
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
                                  className={`h-6 px-1.5 gap-1 btn-neo ${
                                    hasLikedReply
                                      ? "bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400"
                                      : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                  }`}
                                >
                                  <ThumbsUp
                                    className={`h-3 w-3 ${
                                      hasLikedReply ? "fill-current" : ""
                                    }`}
                                  />
                                  <span className="text-xs">
                                    {reply.likeCount ?? 0}
                                  </span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleDislikeReply(comment._id, reply._id)
                                  }
                                  className={`h-6 px-1.5 gap-1 btn-neo ${
                                    hasDislikedReply
                                      ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"
                                      : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                                  }`}
                                >
                                  <ThumbsDown
                                    className={`h-3 w-3 ${
                                      hasDislikedReply ? "fill-current" : ""
                                    }`}
                                  />
                                  <span className="text-xs">
                                    {reply.dislikeCount ?? 0}
                                  </span>
                                </Button>
                                <PointsBadge points={reply.points ?? 0} />
                                {isOwnReply && (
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
                                )}
                                {canDeleteReply && (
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
