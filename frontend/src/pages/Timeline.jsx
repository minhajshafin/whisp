import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import * as whisperAPI from "@/api/whisperAPI";
import * as userAPI from "@/api/userAPI";
import { applyLikeUpdate, applyDislikeUpdate } from "@/lib/whisperState";
import WhisperCard from "@/components/WhisperCard";
import WhisperComposer from "@/components/WhisperComposer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RefreshCw, Loader2, Search, X } from "lucide-react";

const PAGE_LIMIT = 10;

export default function Timeline() {
  const { user } = useAuth();
  const [whispers, setWhispers] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [sort, setSort] = useState("new");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTimeline = useCallback(
    async ({
      pageNum = 1,
      append = false,
      showLoader = true,
      sortMode = sort,
      q = searchQuery,
    } = {}) => {
      try {
        if (showLoader && !append) setLoading(true);
        if (append) setLoadingMore(true);
        setError("");
        const params = { page: pageNum, limit: PAGE_LIMIT, sort: sortMode };
        if (q) params.q = q;

        const res = await whisperAPI.getTimeline(params);
        const items = res.data?.data ?? res.data ?? [];
        const pagination = res.data?.pagination;

        setWhispers((prev) => (append ? [...prev, ...items] : items));
        setPage(pagination?.page || pageNum);
        setHasNext(Boolean(pagination?.hasNext));
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load timeline");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [sort, searchQuery]
  );

  useEffect(() => {
    fetchTimeline({
      pageNum: 1,
      append: false,
      showLoader: true,
      sortMode: sort,
      q: searchQuery,
    });
  }, [fetchTimeline, sort, searchQuery]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearchQuery(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchQuery("");
  };

  const handleCreateWhisper = async (content) => {
    setIsSubmitting(true);
    try {
      const res = await whisperAPI.createWhisper(content);
      if (!searchQuery) {
        setWhispers((prev) => [res.data, ...prev]);
      } else {
        setSearchInput("");
        setSearchQuery("");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLike = async (whisperId) => {
    try {
      const res = await whisperAPI.likeWhisper(whisperId);
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId ? applyLikeUpdate(w, user._id, res.data) : w
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to like whisper");
    }
  };

  const handleDislike = async (whisperId) => {
    try {
      const res = await whisperAPI.dislikeWhisper(whisperId);
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId ? applyDislikeUpdate(w, user._id, res.data) : w
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to dislike whisper");
    }
  };

  const handleEdit = async (whisperId, content) => {
    const res = await whisperAPI.updateWhisper(whisperId, content);
    setWhispers((prev) =>
      prev.map((w) => (w._id === whisperId ? res.data : w))
    );
  };

  const handleDelete = async (whisperId) => {
    await whisperAPI.deleteWhisper(whisperId);
    setWhispers((prev) => prev.filter((w) => w._id !== whisperId));
  };

  const handleBlockUser = async (targetUserId) => {
    await userAPI.blockUser(targetUserId);
    setWhispers((prev) =>
      prev.filter((w) => (w.user?._id || w.user) !== targetUserId)
    );
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchTimeline({
      pageNum: 1,
      append: false,
      showLoader: false,
      sortMode: sort,
      q: searchQuery,
    });
    setIsRefreshing(false);
  };

  const handleLoadMore = async () => {
    if (!hasNext || loadingMore) return;
    await fetchTimeline({
      pageNum: page + 1,
      append: true,
      showLoader: false,
      sortMode: sort,
      q: searchQuery,
    });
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
        <div className="flex items-center justify-between mb-6 animate-slide-up">
          <div>
            <div className="h-8 w-32 skeleton mb-2" />
            <div className="h-4 w-48 skeleton" />
          </div>
          <div className="h-8 w-24 skeleton rounded-full" />
        </div>

        <div className="mb-6 neo-card-dot p-5 animate-slide-up stagger-1">
          <div className="h-24 skeleton mb-3" />
          <div className="flex justify-between items-center">
            <div className="h-8 w-20 skeleton rounded-full" />
            <div className="h-8 w-24 skeleton rounded-full" />
          </div>
        </div>

        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className={`mb-4 neo-card-dot p-5 animate-slide-up stagger-${i + 1}`}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 skeleton rounded-full" />
              <div className="flex-1">
                <div className="h-4 w-32 skeleton mb-1" />
                <div className="h-3 w-24 skeleton" />
              </div>
            </div>
            <div className="space-y-2 mb-3">
              <div className="h-4 skeleton" />
              <div className="h-4 w-5/6 skeleton" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-6 py-6 smooth-scroll relative">
      {/* Left sidebar (desktop only) */}
      <aside className="hidden lg:block w-56 shrink-0">
        <div className="neo-card-dot p-4 sticky top-24 space-y-2">
          <p className="text-xs font-semibold text-neo-muted uppercase tracking-widest mb-3">
            Navigate
          </p>
          {[
            { label: "Timeline", to: "/timeline" },
            { label: "Friends", to: "/friends" },
            { label: "Messages", to: "/messages" },
            { label: "Profile", to: `/profile/${user?._id}` },
            { label: "Settings", to: "/settings" },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="block px-3 py-2 rounded-lg text-sm text-neo-secondary hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </aside>

      {/* Center feed */}
      <div className="flex-1 min-w-0 max-w-2xl mx-auto lg:mx-0 px-2 sm:px-4 lg:px-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 animate-slide-up">
          <div>
            <h1 className="text-2xl font-semibold text-neo-primary mb-1">
              Timeline
            </h1>
            <p className="text-xs text-neo-muted">
              Your inner circle of friends
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-border p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setSort("new")}
                className={`px-3 py-1 rounded-full transition-colors ${
                  sort === "new"
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-neo-muted hover:text-neo-primary"
                }`}
              >
                New
              </button>
              <button
                type="button"
                onClick={() => setSort("top")}
                className={`px-3 py-1 rounded-full transition-colors ${
                  sort === "top"
                    ? "bg-primary text-primary-foreground font-medium"
                    : "text-neo-muted hover:text-neo-primary"
                }`}
              >
                Top
              </button>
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
        </div>

        {/* Feed keyword search */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search whispers in your circle..."
              className="pl-8 pr-8 h-8 text-xs"
            />
            {(searchInput || searchQuery) && (
              <button
                type="button"
                aria-label="Clear whisper search"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Button type="submit" size="sm" variant="outline" className="h-8 text-xs">
            Filter
          </Button>
        </form>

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
            <p className="text-neo-muted text-sm mb-1">
              {searchQuery
                ? `No whispers matching "${searchQuery}"`
                : "No whispers yet"}
            </p>
            <p className="text-xs text-neo-muted">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="underline text-neo-primary"
                >
                  Clear filter
                </button>
              ) : (
                <>
                  Post something or{" "}
                  <Link to="/friends" className="underline text-neo-primary">
                    connect with friends
                  </Link>
                </>
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-0">
            {whispers.map((whisper) => (
              <WhisperCard
                key={whisper._id}
                whisper={whisper}
                onLike={handleLike}
                onDislike={handleDislike}
                onEdit={handleEdit}
                onDelete={handleDelete}
                onBlockUser={handleBlockUser}
                currentUserId={user._id}
                onCommentUpdate={handleCommentUpdate}
              />
            ))}

            {hasNext && (
              <div className="flex justify-center pt-2 pb-6">
                <Button
                  variant="outline"
                  onClick={handleLoadMore}
                  disabled={loadingMore}
                  className="gap-2"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    "Load more whispers"
                  )}
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right sidebar (desktop only) */}
      <aside className="hidden xl:block w-64 shrink-0">
        <div className="neo-card-dot p-4 sticky top-24">
          <p className="text-xs font-semibold text-neo-muted uppercase tracking-widest mb-3">
            Circle Feed
          </p>
          <p className="text-xs text-neo-muted leading-relaxed">
            Private to you and your friends. No public feeds, no follower counts.
          </p>
          <div className="neo-divider mt-4 mb-3" />
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className="text-neo-muted">Loaded</span>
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
