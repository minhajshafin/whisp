import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  MoreVertical,
  Clock,
  TrendingUp,
  Pencil,
  Trash2,
  ExternalLink,
  Ban,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import CommentSection from "@/components/CommentSection";
import UserAvatar from "@/components/UserAvatar";

export default function WhisperCard({
  whisper,
  onLike,
  onDislike,
  onEdit,
  onDelete,
  onBlockUser,
  currentUserId,
  onCommentUpdate,
  defaultShowComments = false,
}) {
  const [isLiking, setIsLiking] = useState(false);
  const [isDisliking, setIsDisliking] = useState(false);
  const [justLiked, setJustLiked] = useState(false);
  const [justDisliked, setJustDisliked] = useState(false);
  const [showComments, setShowComments] = useState(defaultShowComments);

  const [menuOpen, setMenuOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(whisper.content || "");
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [actionError, setActionError] = useState("");
  const menuRef = useRef(null);

  const ownerId = whisper.user?._id || whisper.user;
  const isOwner = ownerId?.toString() === currentUserId?.toString();
  const hasLiked = whisper.likes?.includes(currentUserId);
  const hasDisliked = whisper.dislikes?.includes(currentUserId);

  useEffect(() => {
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLike = async () => {
    if (isLiking || isDisliking) return;
    setIsLiking(true);
    setJustLiked(true);
    setTimeout(() => setJustLiked(false), 300);
    try {
      await onLike(whisper._id);
    } finally {
      setIsLiking(false);
    }
  };

  const handleDislike = async () => {
    if (isLiking || isDisliking) return;
    setIsDisliking(true);
    setJustDisliked(true);
    setTimeout(() => setJustDisliked(false), 300);
    try {
      await onDislike(whisper._id);
    } finally {
      setIsDisliking(false);
    }
  };

  const handleStartEdit = () => {
    setEditContent(whisper.content || "");
    setActionError("");
    setIsEditing(true);
    setMenuOpen(false);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    const trimmed = editContent.trim();
    if (!trimmed) {
      setActionError("Whisper content cannot be empty");
      return;
    }
    if (trimmed.length > 280) {
      setActionError("Whisper cannot exceed 280 characters");
      return;
    }
    if (!onEdit) return;
    setIsSavingEdit(true);
    setActionError("");
    try {
      await onEdit(whisper._id, trimmed);
      setIsEditing(false);
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to update whisper");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteClick = async () => {
    if (!onDelete) return;
    if (!window.confirm("Delete this whisper? This cannot be undone.")) return;
    setMenuOpen(false);
    setIsDeleting(true);
    setActionError("");
    try {
      await onDelete(whisper._id);
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to delete whisper");
      setIsDeleting(false);
    }
  };

  const handleBlockClick = async () => {
    if (!onBlockUser || !ownerId) return;
    if (
      !window.confirm(
        `Block @${whisper.user?.username || "this user"}? You will also unfriend each other.`
      )
    ) {
      return;
    }
    setMenuOpen(false);
    try {
      await onBlockUser(ownerId);
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to block user");
    }
  };

  const timeAgo = formatDistanceToNow(new Date(whisper.createdAt), {
    addSuffix: true,
  });

  const totalEngagement =
    (whisper.likeCount || 0) +
    (whisper.dislikeCount || 0) +
    (whisper.comments?.length || 0);
  const isPopular = totalEngagement >= 5;

  return (
    <Card className="mb-4 neo-card-dot overflow-visible animate-slide-up group">
      <CardHeader className="pb-3 px-5 pt-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <Link to={`/profile/${ownerId}`} className="neo-avatar rounded-full">
              <UserAvatar
                username={whisper.user?.username}
                avatar={whisper.user?.avatar}
                size="lg"
              />
            </Link>
            <div>
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/profile/${ownerId}`}
                  className="font-medium text-sm text-neo-primary hover:underline transition-colors"
                >
                  @{whisper.user?.username || "unknown"}
                </Link>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <Clock className="h-3 w-3 text-neo-muted" />
                <Link
                  to={`/whispers/${whisper._id}`}
                  className="text-xs text-neo-muted hover:underline"
                >
                  {timeAgo}
                </Link>
                {whisper.editedAt && (
                  <span className="text-[11px] text-neo-muted">(edited)</span>
                )}
                {isPopular && (
                  <>
                    <span className="text-neo-muted">•</span>
                    <div className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400">
                      <TrendingUp className="h-3 w-3" />
                      <span className="font-medium">Popular</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          <div ref={menuRef} className="relative">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Whisper actions"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="h-7 w-7 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              <MoreVertical className="h-3.5 w-3.5 text-neo-muted" />
            </Button>

            {menuOpen && (
              <div className="absolute right-0 mt-1 w-44 rounded-lg border border-border bg-card shadow-lg py-1 z-30 text-xs">
                <Link
                  to={`/whispers/${whisper._id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3 py-2 hover:bg-muted text-foreground"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View thread
                </Link>
                {isOwner && onEdit && (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted text-foreground text-left"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit whisper
                  </button>
                )}
                {isOwner && onDelete && (
                  <button
                    type="button"
                    onClick={handleDeleteClick}
                    disabled={isDeleting}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 text-left"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete whisper
                  </button>
                )}
                {!isOwner && onBlockUser && (
                  <button
                    type="button"
                    onClick={handleBlockClick}
                    className="w-full flex items-center gap-2 px-3 py-2 hover:bg-red-50 dark:hover:bg-red-950/30 text-red-600 dark:text-red-400 text-left"
                  >
                    <Ban className="h-3.5 w-3.5" />
                    Block @{whisper.user?.username}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="pb-4 px-5">
        {actionError && (
          <Alert variant="destructive" className="mb-3 py-2 text-xs">
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        )}

        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-2">
            <Textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              maxLength={280}
              rows={3}
              disabled={isSavingEdit}
              className="resize-none text-sm"
              autoFocus
            />
            <div className="flex items-center justify-between">
              <span className="text-xs text-neo-muted">
                {280 - editContent.length} remaining
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setIsEditing(false);
                    setActionError("");
                  }}
                  disabled={isSavingEdit}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSavingEdit}>
                  {isSavingEdit ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>
          </form>
        ) : (
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-neo-primary">
            {whisper.content}
          </p>
        )}
      </CardContent>

      <CardFooter className="pt-3 px-5 pb-4 flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            disabled={isLiking || isDisliking}
            aria-label="Like whisper"
            className={`gap-1.5 h-8 px-2.5 transition-all btn-neo ${
              hasLiked
                ? "bg-violet-50 dark:bg-violet-950/30 text-violet-600 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-950/50"
                : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
            } ${justLiked ? "animate-pulse-subtle" : ""}`}
          >
            <ThumbsUp
              className={`h-3.5 w-3.5 ${hasLiked ? "fill-current" : ""}`}
            />
            <span className="text-xs font-medium">
              {whisper.likeCount || 0}
            </span>
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleDislike}
            disabled={isLiking || isDisliking}
            aria-label="Dislike whisper"
            className={`gap-1.5 h-8 px-2.5 transition-all btn-neo ${
              hasDisliked
                ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/50"
                : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
            } ${justDisliked ? "animate-pulse-subtle" : ""}`}
          >
            <ThumbsDown
              className={`h-3.5 w-3.5 ${hasDisliked ? "fill-current" : ""}`}
            />
            <span className="text-xs font-medium">
              {whisper.dislikeCount || 0}
            </span>
          </Button>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-background neo-border shadow-sm">
          <span
            className={`text-xs font-medium ${
              whisper.points > 0
                ? "text-emerald-600 dark:text-emerald-400"
                : whisper.points < 0
                ? "text-red-600 dark:text-red-400"
                : "text-neo-secondary"
            }`}
          >
            {whisper.points > 0 ? "+" : ""}
            {whisper.points || 0}
          </span>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowComments((prev) => !prev)}
          aria-label="Toggle comments"
          className={`gap-1.5 h-8 px-2.5 ml-auto transition-colors ${
            showComments
              ? "bg-zinc-100 dark:bg-zinc-900"
              : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5 text-neo-muted" />
          <span className="text-xs font-medium text-neo-secondary">
            {whisper.comments?.length || 0}
          </span>
        </Button>
      </CardFooter>

      {showComments && (
        <CommentSection
          whisperId={whisper._id}
          whisperOwnerId={ownerId}
          comments={whisper.comments || []}
          currentUserId={currentUserId}
          onCommentUpdate={(updated) =>
            onCommentUpdate && onCommentUpdate(whisper._id, updated)
          }
        />
      )}
    </Card>
  );
}
