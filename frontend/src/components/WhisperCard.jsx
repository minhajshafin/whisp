import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  MoreVertical,
  Clock,
  TrendingUp,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import CommentSection from "@/components/CommentSection";

export default function WhisperCard({
  whisper,
  onLike,
  onDislike,
  currentUserId,
  onCommentUpdate,
}) {
  const [isLiking, setIsLiking] = useState(false);
  const [isDisliking, setIsDisliking] = useState(false);
  const [justLiked, setJustLiked] = useState(false);
  const [justDisliked, setJustDisliked] = useState(false);
  const [showComments, setShowComments] = useState(false);

  const hasLiked = whisper.likes?.includes(currentUserId);
  const hasDisliked = whisper.dislikes?.includes(currentUserId);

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

  const timeAgo = formatDistanceToNow(new Date(whisper.createdAt), {
    addSuffix: true,
  });

  // Calculate engagement score for visual indicator
  const totalEngagement =
    (whisper.likeCount || 0) +
    (whisper.dislikeCount || 0) +
    (whisper.comments?.length || 0);
  const isPopular = totalEngagement >= 5;

  return (
    <Card className="mb-4 neo-card-dot overflow-hidden animate-slide-up group">
      <CardHeader className="pb-3 px-5 pt-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="neo-avatar relative">
              <div className="w-10 h-10 rounded-full bg-linear-to-br from-violet-100 to-purple-100 dark:from-violet-950 dark:to-purple-950 flex items-center justify-center text-violet-700 dark:text-violet-300 font-medium text-sm ring-1 ring-violet-200 dark:ring-violet-800 shadow-sm">
                {whisper.user?.username?.[0]?.toUpperCase() || "?"}
              </div>
              {/* Online status indicator */}
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 rounded-full ring-2 ring-white dark:ring-zinc-950"></div>
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <Link
                  to={`/profile/${whisper.user?._id}`}
                  className="font-medium text-sm text-neo-primary hover:accent-primary transition-colors"
                >
                  @{whisper.user?.username || "unknown"}
                </Link>
                {/* Optional verified badge for future use */}
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Clock className="h-3 w-3 text-neo-muted" />
                <p className="text-xs text-neo-muted">{timeAgo}</p>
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
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors opacity-0 group-hover:opacity-100"
          >
            <MoreVertical className="h-3.5 w-3.5 text-neo-muted" />
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pb-4 px-5">
        <p className="text-[15px] leading-relaxed whitespace-pre-wrap text-neo-primary">
          {whisper.content}
        </p>
      </CardContent>

      <CardFooter className="pt-3 px-5 pb-4 flex items-center gap-3">
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLike}
            disabled={isLiking || isDisliking}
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

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white dark:bg-zinc-950 neo-border shadow-sm">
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
