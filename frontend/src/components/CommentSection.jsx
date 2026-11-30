import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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

  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editText, setEditText] = useState("");
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const isWhisperOwner =
    whisperOwnerId?.toString() === currentUserId?.toString();

  const notifyUpdate = (updatedComments) => {
    if (onCommentUpdate) onCommentUpdate(updatedComments);
  };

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
      className={`text-[11px] font-mono-label font-bold px-2 py-0.5 rounded-full border-2 ${
        points > 0
          ? "bg-[var(--nb-butter)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
          : points < 0
          ? "bg-[var(--nb-peach)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
          : "bg-card text-muted-foreground border-[var(--nb-border-color)]"
      }`}
    >
      {points > 0 ? "+" : ""}
      {points ?? 0}
    </span>
  );

  return (
    <div className="px-5 pb-5 pt-3 border-t-2 border-dashed border-[var(--nb-border-color)]/35 space-y-4 animate-slide-up">
      {error && (
        <Alert variant="destructive" className="py-2 text-xs">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* New comment input */}
      <form onSubmit={handleAddComment} className="flex items-center gap-2.5">
        <UserAvatar username={user?.username} avatar={user?.avatar} size="sm" />
        <div className="flex-1 flex gap-2">
          <Input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Write a comment..."
            maxLength={500}
            className="h-9 text-sm"
            disabled={isSubmitting}
          />
          <Button
            type="submit"
            size="sm"
            disabled={isSubmitting || !newComment.trim()}
            className="h-9 px-3.5"
          >
            <Send className="h-3.5 w-3.5" />
          </Button>
        </div>
      </form>

      {/* Comment list */}
      {comments.length === 0 ? (
        <p className="text-xs font-mono-label text-muted-foreground text-center py-2">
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
              <div
                key={comment._id}
                className="space-y-2.5 p-3 rounded-xl bg-secondary/75 border-2 border-[var(--nb-border-color)]"
              >
                <div className="flex items-start gap-2.5">
                  <UserAvatar
                    username={comment.user?.username}
                    avatar={comment.user?.avatar}
                    size="sm"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <Link
                        to={`/profile/${commentAuthorId}`}
                        className="text-xs font-mono-label font-bold text-foreground hover:underline"
                      >
                        @{comment.user?.username || "unknown"}
                      </Link>
                      <span className="text-[11px] font-mono-label text-muted-foreground">
                        {comment.createdAt
                          ? formatDistanceToNow(new Date(comment.createdAt), {
                              addSuffix: true,
                            })
                          : ""}
                      </span>
                      {comment.editedAt && (
                        <span className="text-[11px] font-mono-label text-muted-foreground">
                          (edited)
                        </span>
                      )}
                    </div>

                    {isEditingThis ? (
                      <div className="flex gap-2 mt-1.5">
                        <Input
                          type="text"
                          value={editText}
                          onChange={(e) => setEditText(e.target.value)}
                          maxLength={500}
                          className="h-8 text-sm"
                          autoFocus
                        />
                        <Button
                          size="icon-sm"
                          onClick={saveEdit}
                          disabled={isSavingEdit}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="icon-sm"
                          variant="outline"
                          onClick={cancelEdit}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <p className="text-sm text-foreground mt-0.5 leading-snug">
                        {comment.text}
                      </p>
                    )}

                    {!isEditingThis && (
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleLikeComment(comment._id)}
                          className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full border-2 text-xs font-mono-label font-bold transition-colors cursor-pointer ${
                            hasLikedComment
                              ? "bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
                              : "bg-card text-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-mint)]/50"
                          }`}
                        >
                          <ThumbsUp
                            className={`h-3 w-3 ${
                              hasLikedComment ? "fill-current" : ""
                            }`}
                          />
                          <span>{comment.likeCount ?? 0}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDislikeComment(comment._id)}
                          className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full border-2 text-xs font-mono-label font-bold transition-colors cursor-pointer ${
                            hasDislikedComment
                              ? "bg-[var(--nb-coral)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
                              : "bg-card text-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-coral)]/50"
                          }`}
                        >
                          <ThumbsDown
                            className={`h-3 w-3 ${
                              hasDislikedComment ? "fill-current" : ""
                            }`}
                          />
                          <span>{comment.dislikeCount ?? 0}</span>
                        </button>
                        <PointsBadge points={comment.points ?? 0} />
                        <button
                          type="button"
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
                          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-full border-2 border-transparent hover:border-[var(--nb-border-color)] hover:bg-[var(--nb-sky)] hover:text-[var(--nb-ink)] text-xs font-mono-label font-bold text-muted-foreground transition-colors cursor-pointer"
                        >
                          <CornerDownRight className="h-3 w-3" />
                          Reply
                        </button>
                        {isOwnComment && (
                          <button
                            type="button"
                            onClick={() => startEditComment(comment)}
                            aria-label="Edit comment"
                            className="inline-flex items-center justify-center h-7 w-7 rounded-full hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] text-muted-foreground transition-colors cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                        )}
                        {canDeleteComment && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment._id)}
                            aria-label="Delete comment"
                            className="inline-flex items-center justify-center h-7 w-7 rounded-full hover:bg-[var(--nb-coral)] hover:text-[var(--nb-ink)] text-muted-foreground transition-colors cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {isReplyingToThis && (
                  <form
                    onSubmit={handleAddReply}
                    className="flex items-center gap-2 ml-8"
                  >
                    <UserAvatar
                      username={user?.username}
                      avatar={user?.avatar}
                      size="xs"
                    />
                    <Input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder={`Reply to @${replyingTo.username}...`}
                      maxLength={500}
                      className="h-8 text-sm"
                      disabled={isSubmittingReply}
                      autoFocus
                    />
                    <Button
                      type="submit"
                      size="icon-sm"
                      disabled={isSubmittingReply || !replyText.trim()}
                    >
                      <Send className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyText("");
                      }}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </form>
                )}

                {comment.replies?.length > 0 && (
                  <div className="ml-8 space-y-2 border-l-2 border-dashed border-[var(--nb-border-color)]/45 pl-3">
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
                        <div
                          key={reply._id}
                          className="flex items-start gap-2 p-2.5 rounded-xl bg-card border-2 border-[var(--nb-border-color)]"
                        >
                          <UserAvatar
                            username={reply.user?.username}
                            avatar={reply.user?.avatar}
                            size="xs"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <Link
                                to={`/profile/${replyAuthorId}`}
                                className="text-xs font-mono-label font-bold text-foreground hover:underline"
                              >
                                @{reply.user?.username || "unknown"}
                              </Link>
                              <span className="text-[11px] font-mono-label text-muted-foreground">
                                {reply.createdAt
                                  ? formatDistanceToNow(
                                      new Date(reply.createdAt),
                                      { addSuffix: true }
                                    )
                                  : ""}
                              </span>
                              {reply.editedAt && (
                                <span className="text-[11px] font-mono-label text-muted-foreground">
                                  (edited)
                                </span>
                              )}
                            </div>

                            {isEditingReply ? (
                              <div className="flex gap-2 mt-1">
                                <Input
                                  type="text"
                                  value={editText}
                                  onChange={(e) => setEditText(e.target.value)}
                                  maxLength={500}
                                  className="h-8 text-sm"
                                  autoFocus
                                />
                                <Button
                                  size="icon-sm"
                                  onClick={saveEdit}
                                  disabled={isSavingEdit}
                                >
                                  <Check className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="outline"
                                  onClick={cancelEdit}
                                >
                                  <X className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <p className="text-sm text-foreground mt-0.5 leading-snug">
                                {reply.text}
                              </p>
                            )}

                            {!isEditingReply && (
                              <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleLikeReply(comment._id, reply._id)
                                  }
                                  className={`inline-flex items-center gap-1 h-6 px-2 rounded-full border-2 text-[11px] font-mono-label font-bold transition-colors cursor-pointer ${
                                    hasLikedReply
                                      ? "bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
                                      : "bg-secondary text-secondary-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-mint)]/50"
                                  }`}
                                >
                                  <ThumbsUp
                                    className={`h-2.5 w-2.5 ${
                                      hasLikedReply ? "fill-current" : ""
                                    }`}
                                  />
                                  <span>{reply.likeCount ?? 0}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDislikeReply(comment._id, reply._id)
                                  }
                                  className={`inline-flex items-center gap-1 h-6 px-2 rounded-full border-2 text-[11px] font-mono-label font-bold transition-colors cursor-pointer ${
                                    hasDislikedReply
                                      ? "bg-[var(--nb-coral)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
                                      : "bg-secondary text-secondary-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-coral)]/50"
                                  }`}
                                >
                                  <ThumbsDown
                                    className={`h-2.5 w-2.5 ${
                                      hasDislikedReply ? "fill-current" : ""
                                    }`}
                                  />
                                  <span>{reply.dislikeCount ?? 0}</span>
                                </button>
                                <PointsBadge points={reply.points ?? 0} />
                                {isOwnReply && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      startEditReply(comment._id, reply)
                                    }
                                    aria-label="Edit reply"
                                    className="inline-flex items-center justify-center h-6 w-6 rounded-full hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] text-muted-foreground transition-colors cursor-pointer"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                )}
                                {canDeleteReply && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDeleteReply(comment._id, reply._id)
                                    }
                                    aria-label="Delete reply"
                                    className="inline-flex items-center justify-center h-6 w-6 rounded-full hover:bg-[var(--nb-coral)] hover:text-[var(--nb-ink)] text-muted-foreground transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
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
