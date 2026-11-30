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
import whispMascot from "@/assets/whisp-mascot.png";
import { RefreshCw, Loader2, Search, X, Clock, TrendingUp } from "lucide-react";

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
            <div className="h-8 w-32 nb-skeleton mb-2" />
            <div className="h-4 w-48 nb-skeleton" />
          </div>
          <div className="h-9 w-28 nb-skeleton rounded-full" />
        </div>

        <div className="mb-6 nb-card p-5 animate-slide-up stagger-1">
          <div className="h-24 nb-skeleton mb-3" />
          <div className="flex justify-between items-center">
            <div className="h-8 w-20 nb-skeleton rounded-full" />
            <div className="h-8 w-24 nb-skeleton rounded-xl" />
          </div>
        </div>

        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className={`mb-4 nb-card p-5 animate-slide-up stagger-${i}`}
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 nb-skeleton rounded-full" />
              <div className="flex-1">
                <div className="h-4 w-32 nb-skeleton mb-1.5" />
                <div className="h-3 w-24 nb-skeleton" />
              </div>
            </div>
            <div className="space-y-2 mb-3">
              <div className="h-4 nb-skeleton" />
              <div className="h-4 w-5/6 nb-skeleton" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex gap-6 py-4 relative">
      {/* Left sidebar (desktop only) */}
      <aside className="hidden lg:block w-56 shrink-0">
        <div className="nb-card p-4 sticky top-24 space-y-2.5">
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-lavender)]">
            NAVIGATE
          </span>
          <div className="space-y-1.5 pt-1">
            {[
              { label: "Timeline", to: "/timeline", active: true },
              { label: "Friends", to: "/friends" },
              { label: "Messages", to: "/messages" },
              { label: "Profile", to: `/profile/${user?._id}` },
              { label: "Settings", to: "/settings" },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`block px-3 py-2 rounded-xl text-xs font-mono-label font-bold border-2 transition-colors ${
                  item.active
                    ? "bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[2px_2px_0_var(--nb-ink)]"
                    : "border-transparent text-foreground hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-ink)]"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </aside>

      {/* Center feed */}
      <div className="flex-1 min-w-0 max-w-2xl mx-auto lg:mx-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 animate-slide-up">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-foreground leading-none">
              Timeline
            </h1>
            <p className="text-xs font-mono-label text-muted-foreground mt-1">
              Your inner circle of friends
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div
              className="inline-flex gap-1.5"
              role="group"
              aria-label="Sort whispers"
            >
              <button
                type="button"
                aria-pressed={sort === "new"}
                onClick={() => setSort("new")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 text-xs font-mono-label font-bold transition-all cursor-pointer ${
                  sort === "new"
                    ? "bg-[var(--nb-sky)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[2px_2px_0_var(--nb-ink)]"
                    : "bg-card text-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)]"
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                New
              </button>
              <button
                type="button"
                aria-pressed={sort === "top"}
                onClick={() => setSort("top")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border-2 text-xs font-mono-label font-bold transition-all cursor-pointer ${
                  sort === "top"
                    ? "bg-[var(--nb-sky)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[2px_2px_0_var(--nb-ink)]"
                    : "bg-card text-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)]"
                }`}
              >
                <TrendingUp className="h-3.5 w-3.5" />
                Top
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="gap-1.5"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {/* Feed keyword search */}
        <form onSubmit={handleSearchSubmit} className="flex gap-2 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search whispers in your circle..."
              className="pl-10 pr-9 h-10 text-sm"
            />
            {(searchInput || searchQuery) && (
              <button
                type="button"
                aria-label="Clear whisper search"
                onClick={handleClearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button type="submit" variant="secondary" className="h-10 px-4">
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
          <div className="nb-card p-10 text-center space-y-3 animate-slide-up stagger-2">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--nb-ink)] border-2 border-[var(--nb-border-color)] shadow-[4px_4px_0_var(--nb-butter)] -rotate-3 p-2.5 flex items-center justify-center">
              <img
                src={whispMascot}
                alt=""
                className="w-full h-full object-contain"
              />
            </div>
            <p className="font-display font-extrabold text-lg text-foreground">
              {searchQuery
                ? `No whispers matching "${searchQuery}"`
                : "No whispers yet"}
            </p>
            <p className="text-xs font-mono-label text-muted-foreground">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="underline font-bold text-foreground cursor-pointer"
                >
                  Clear filter
                </button>
              ) : (
                <>
                  Post something above or{" "}
                  <Link
                    to="/friends"
                    className="underline font-bold text-foreground"
                  >
                    connect with friends
                  </Link>
                </>
              )}
            </p>
          </div>
        ) : (
          <div>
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
        <div className="nb-card-sky p-4 sticky top-24 space-y-3">
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-butter)]">
            CIRCLE FEED
          </span>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Private to you and your friends. No public feeds, no follower counts.
          </p>
          <div className="nb-divider" />
          <div className="flex justify-between items-center text-xs font-mono-label">
            <span className="text-muted-foreground">Loaded</span>
            <span className="nb-pill px-2.5 py-0.5 text-[11px] bg-[var(--nb-mint)]">
              {whispers.length} whispers
            </span>
          </div>
        </div>
      </aside>
    </div>
  );
}
