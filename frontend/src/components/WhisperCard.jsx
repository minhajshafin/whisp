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
    <Card className="mb-5 py-0 nb-card-interactive overflow-visible animate-slide-up group">
      <CardHeader className="pb-2 px-5 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={`/profile/${ownerId}`} className="shrink-0">
              <UserAvatar
                username={whisper.user?.username}
                avatar={whisper.user?.avatar}
                size="lg"
              />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to={`/profile/${ownerId}`}
                  className="font-mono-label font-bold text-sm text-foreground hover:underline underline-offset-4 truncate"
                >
                  @{whisper.user?.username || "unknown"}
                </Link>
                {isPopular && (
                  <span className="nb-pill px-2 py-0.5 text-[10px] bg-[var(--nb-butter)]">
                    <TrendingUp className="h-3 w-3" />
                    Popular
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5 flex-wrap text-xs font-mono-label text-muted-foreground">
                <Clock className="h-3 w-3" />
                <Link
                  to={`/whispers/${whisper._id}`}
                  className="hover:underline"
                >
                  {timeAgo}
                </Link>
                {whisper.editedAt && (
                  <span className="text-[11px]">(edited)</span>
                )}
              </div>
            </div>
          </div>

          <div ref={menuRef} className="relative">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Whisper actions"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <MoreVertical className="h-4 w-4" />
            </Button>

            {menuOpen && (
              <div className="absolute right-0 mt-1.5 w-48 rounded-2xl border-[2.5px] border-[var(--nb-border-color)] bg-card text-card-foreground shadow-[6px_6px_0_var(--nb-sky)] py-1.5 z-30 text-xs font-mono-label font-bold">
                <Link
                  to={`/whispers/${whisper._id}`}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  View thread
                </Link>
                {isOwner && onEdit && (
                  <button
                    type="button"
                    onClick={handleStartEdit}
                    className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--nb-sky)] hover:text-[var(--nb-ink)] text-left transition-colors cursor-pointer"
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
                    className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--nb-coral)] hover:text-[var(--nb-ink)] text-left transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete whisper
                  </button>
                )}
                {!isOwner && onBlockUser && (
                  <button
                    type="button"
                    onClick={handleBlockClick}
                    className="w-full flex items-center gap-2 px-3.5 py-2 hover:bg-[var(--nb-coral)] hover:text-[var(--nb-ink)] text-left transition-colors cursor-pointer"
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

      <CardContent className="pb-3 px-5">
        {actionError && (
          <Alert variant="destructive" className="mb-3 py-2 text-xs">
            <AlertDescription>{actionError}</AlertDescription>
          </Alert>
        )}

        {isEditing ? (
          <form onSubmit={handleSaveEdit} className="space-y-2.5">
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
              <span className="text-xs font-mono-label font-bold text-muted-foreground">
                {280 - editContent.length} remaining
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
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
          <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-foreground">
            {whisper.content}
          </p>
        )}
      </CardContent>

      <CardFooter className="pt-2 px-5 pb-4 flex items-center gap-2 flex-wrap">
        <button
          type="button"
          onClick={handleLike}
          disabled={isLiking || isDisliking}
          aria-label="Like whisper"
          aria-pressed={hasLiked}
          className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full border-2 font-mono-label font-bold text-xs transition-[translate,background-color,box-shadow] duration-150 cursor-pointer disabled:opacity-50 ${
            hasLiked
              ? "bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[2px_2px_0_var(--nb-ink)]"
              : "bg-secondary text-secondary-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-mint)]/50"
          } ${justLiked ? "animate-pulse-subtle" : ""}`}
        >
          <ThumbsUp
            className={`h-3.5 w-3.5 ${hasLiked ? "fill-current" : ""}`}
          />
          <span>{whisper.likeCount || 0}</span>
        </button>

        <button
          type="button"
          onClick={handleDislike}
          disabled={isLiking || isDisliking}
          aria-label="Dislike whisper"
          aria-pressed={hasDisliked}
          className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full border-2 font-mono-label font-bold text-xs transition-[translate,background-color,box-shadow] duration-150 cursor-pointer disabled:opacity-50 ${
            hasDisliked
              ? "bg-[var(--nb-coral)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[2px_2px_0_var(--nb-ink)]"
              : "bg-secondary text-secondary-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-coral)]/50"
          } ${justDisliked ? "animate-pulse-subtle" : ""}`}
        >
          <ThumbsDown
            className={`h-3.5 w-3.5 ${hasDisliked ? "fill-current" : ""}`}
          />
          <span>{whisper.dislikeCount || 0}</span>
        </button>

        <span
          className={`inline-flex items-center min-h-[34px] px-3 py-1 rounded-full border-2 font-mono-label font-bold text-xs ${
            whisper.points > 0
              ? "bg-[var(--nb-butter)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
              : whisper.points < 0
              ? "bg-[var(--nb-peach)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
              : "bg-card text-foreground border-[var(--nb-border-color)]"
          }`}
        >
          {whisper.points > 0 ? "+" : ""}
          {whisper.points || 0} pts
        </span>

        <button
          type="button"
          onClick={() => setShowComments((prev) => !prev)}
          aria-label="Toggle comments"
          aria-expanded={showComments}
          className={`ml-auto inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full border-2 font-mono-label font-bold text-xs transition-colors cursor-pointer ${
            showComments
              ? "bg-[var(--nb-butter)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[2px_2px_0_var(--nb-ink)]"
              : "bg-card text-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-sky)] hover:text-[var(--nb-ink)]"
          }`}
        >
          <MessageCircle className="h-3.5 w-3.5" />
          <span>{whisper.comments?.length || 0}</span>
        </button>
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
