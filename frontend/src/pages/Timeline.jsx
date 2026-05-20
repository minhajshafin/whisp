import { useState, useEffect, useContext } from "react";
import { AuthContext } from "@/context/AuthContext";
import axiosInstance from "@/api/axiosInstance";
import WhisperCard from "@/components/WhisperCard";
import WhisperComposer from "@/components/WhisperComposer";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, RefreshCw } from "lucide-react";

export default function Timeline() {
  const { user } = useContext(AuthContext);
  const [whispers, setWhispers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTimeline = async (showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      setError("");
      const res = await axiosInstance.get("/whispers/timeline");
      setWhispers(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load timeline");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTimeline();
  }, []);

  const handleCreateWhisper = async (content) => {
    setIsSubmitting(true);
    try {
      const res = await axiosInstance.post("/whispers", { content });
      // Add new whisper to the top of the feed
      setWhispers([res.data, ...whispers]);
    } catch (err) {
      throw err; // Let WhisperComposer handle the error
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (whisperId) => {
    try {
      const res = await axiosInstance.post(`/whispers/${whisperId}/like`);
      // Update whisper in state
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId
            ? {
                ...w,
                likes:
                  res.data.likeCount > w.likeCount
                    ? [...w.likes, user._id]
                    : w.likes.filter((id) => id !== user._id),
                dislikes: w.dislikes.filter((id) => id !== user._id),
                likeCount: res.data.likeCount,
                dislikeCount: res.data.dislikeCount,
                points: res.data.points,
              }
            : w
        )
      );
    } catch (err) {
      console.error("Failed to like whisper:", err);
    }
  };

  const handleDislike = async (whisperId) => {
    try {
      const res = await axiosInstance.post(`/whispers/${whisperId}/dislike`);
      // Update whisper in state
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId
            ? {
                ...w,
                likes: w.likes.filter((id) => id !== user._id),
                dislikes:
                  res.data.dislikeCount > w.dislikeCount
                    ? [...w.dislikes, user._id]
                    : w.dislikes.filter((id) => id !== user._id),
                likeCount: res.data.likeCount,
                dislikeCount: res.data.dislikeCount,
                points: res.data.points,
              }
            : w
        )
      );
    } catch (err) {
      console.error("Failed to dislike whisper:", err);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchTimeline(false);
    setIsRefreshing(false);
  };

  const handleCommentUpdate = (whisperId, updatedComments) => {
    setWhispers((prev) =>
      prev.map((w) =>
        w._id === whisperId ? { ...w, comments: updatedComments } : w
      )
    );
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Skeleton header */}
        <div className="flex items-center justify-between mb-6 animate-slide-up">
          <div>
            <div className="h-8 w-32 skeleton mb-2"></div>
            <div className="h-4 w-48 skeleton"></div>
          </div>
          <div className="h-8 w-24 skeleton rounded-full"></div>
        </div>

        {/* Skeleton composer */}
        <div className="mb-6 neo-card-dot p-5 animate-slide-up stagger-1">
          <div className="h-24 skeleton mb-3"></div>
          <div className="flex justify-between items-center">
            <div className="h-8 w-20 skeleton rounded-full"></div>
            <div className="h-8 w-24 skeleton rounded-full"></div>
          </div>
        </div>

        {/* Skeleton posts */}
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className={`mb-4 neo-card-dot p-5 animate-slide-up stagger-${
              i + 1
            }`}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 skeleton rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 w-32 skeleton mb-1"></div>
                <div className="h-3 w-24 skeleton"></div>
              </div>
            </div>
            <div className="space-y-2 mb-3">
              <div className="h-4 skeleton"></div>
              <div className="h-4 w-5/6 skeleton"></div>
            </div>
            <div className="flex gap-2 pt-3">
              <div className="h-8 w-16 skeleton rounded-full"></div>
              <div className="h-8 w-16 skeleton rounded-full"></div>
              <div className="h-8 w-12 skeleton rounded-full"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-6 py-6 smooth-scroll relative">
      {/* Left sidebar (desktop only) */}
      <aside className="hidden lg:block w-56 flex-shrink-0">
        <div className="neo-card-dot p-4 sticky top-24 space-y-2">
          <p className="text-xs font-semibold text-neo-muted uppercase tracking-widest mb-3">
            Navigate
          </p>
          {[
            { label: "Timeline", href: "/timeline" },
            { label: "Friends", href: "/friends" },
            { label: "Messages", href: "/messages" },
            { label: "Settings", href: "/settings" },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="block px-3 py-2 rounded-lg text-sm text-neo-secondary hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              {item.label}
            </a>
          ))}
        </div>
      </aside>

      {/* Center feed */}
      <div className="flex-1 min-w-0 max-w-2xl mx-auto lg:mx-0 px-4 lg:px-0">
        <div className="flex items-center justify-between mb-6 animate-slide-up">
          <div>
            <h1 className="text-2xl font-semibold text-neo-primary mb-1">
              Timeline
            </h1>
            <p className="text-xs text-neo-muted">What's happening now</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="gap-2 h-8 px-3 hover:bg-zinc-100 dark:hover:bg-zinc-900 btn-neo"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-neo-muted ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
            <span className="text-xs text-neo-secondary">Refresh</span>
          </Button>
        </div>

        <div className="animate-slide-up stagger-1">
          <WhisperComposer
            onSubmit={handleCreateWhisper}
            isSubmitting={isSubmitting}
          />
        </div>

        {error && (
          <Alert variant="destructive" className="mb-6 animate-scale-in">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {whispers.length === 0 ? (
          <div className="text-center py-16 animate-slide-up stagger-2">
            <div className="mb-4 text-4xl opacity-30">🕊️</div>
            <p className="text-neo-muted text-sm mb-1">No whispers yet</p>
            <p className="text-xs text-neo-muted">
              Share something or connect with friends
            </p>
          </div>
        ) : (
          <div className="space-y-0">
            {whispers.map((whisper, index) => (
              <div
                key={whisper._id}
                className={`animate-slide-up stagger-${Math.min(index + 2, 5)}`}
              >
                <WhisperCard
                  whisper={whisper}
                  onLike={handleLike}
                  onDislike={handleDislike}
                  currentUserId={user._id}
                  onCommentUpdate={handleCommentUpdate}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Right sidebar (desktop only) */}
      <aside className="hidden xl:block w-64 flex-shrink-0">
        <div className="neo-card-dot p-4 sticky top-24">
          <p className="text-xs font-semibold text-neo-muted uppercase tracking-widest mb-3">
            About Whisp
          </p>
          <p className="text-xs text-neo-muted leading-relaxed">
            A cozy microblog where short thoughts and hot takes float by.
          </p>
          <div className="neo-divider mt-4 mb-3" />
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-neo-muted">Feed</span>
              <span className="text-neo-secondary font-medium">
                {whispers.length} whispers
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

