import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import * as userAPI from "@/api/userAPI";
import * as friendAPI from "@/api/friendAPI";
import * as whisperAPI from "@/api/whisperAPI";
import { applyLikeUpdate, applyDislikeUpdate } from "@/lib/whisperState";
import ProfileHeader from "@/components/ProfileHeader";
import WhisperCard from "@/components/WhisperCard";
import EditProfileModal from "@/components/EditProfileModal";
import UserAvatar from "@/components/UserAvatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Lock, MessageSquare, Ban } from "lucide-react";

const PAGE_LIMIT = 10;

export default function Profile() {
  const { id } = useParams();
  const { user: currentUser, updateUser } = useAuth();
  const { refreshFriendRequestsCount } = useSocket();
  const [profile, setProfile] = useState(null);
  const [whispers, setWhispers] = useState([]);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [whispersLoading, setWhispersLoading] = useState(true);
  const [whispersForbidden, setWhispersForbidden] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const [isMutualModalOpen, setIsMutualModalOpen] = useState(false);
  const [mutualFriends, setMutualFriends] = useState([]);
  const [mutualLoading, setMutualLoading] = useState(false);

  const isOwnProfile = currentUser?._id === id;

  const fetchUserWhispers = useCallback(
    async ({ pageNum = 1, append = false } = {}) => {
      if (!id) return;
      try {
        if (!append) setWhispersLoading(true);
        else setLoadingMore(true);
        setWhispersForbidden(false);

        const res = await whisperAPI.getWhispersByUser(id, {
          page: pageNum,
          limit: PAGE_LIMIT,
        });
        const items = res.data?.data ?? res.data ?? [];
        const pagination = res.data?.pagination;

        setWhispers((prev) => (append ? [...prev, ...items] : items));
        setPage(pagination?.page || pageNum);
        setHasNext(Boolean(pagination?.hasNext));
      } catch (err) {
        if (err.response?.status === 403) {
          setWhispersForbidden(true);
          setWhispers([]);
        } else {
          setActionError(
            err.response?.data?.message || "Failed to load whispers"
          );
        }
      } finally {
        setWhispersLoading(false);
        setLoadingMore(false);
      }
    },
    [id]
  );

  const fetchProfile = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError("");
      const res = await userAPI.getUserProfile(id);
      setProfile(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchProfile();
      fetchUserWhispers({ pageNum: 1, append: false });
    }
  }, [id, fetchProfile, fetchUserWhispers]);

  const refreshProfileAndWhispers = async () => {
    try {
      const res = await userAPI.getUserProfile(id);
      setProfile(res.data);
      await fetchUserWhispers({ pageNum: 1, append: false });
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to refresh profile"
      );
    }
  };

  const runFriendAction = async (fn) => {
    setActionError("");
    setActionLoading(true);
    try {
      await fn();
      await refreshProfileAndWhispers();
      refreshFriendRequestsCount();
    } catch (err) {
      setActionError(err.response?.data?.message || "Action failed");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendRequest = () =>
    runFriendAction(() => friendAPI.sendRequest(id));
  const handleCancelRequest = () =>
    runFriendAction(() => friendAPI.cancelRequest(id));
  const handleAcceptRequest = () =>
    runFriendAction(() => friendAPI.acceptRequest(id));
  const handleRejectRequest = () =>
    runFriendAction(() => friendAPI.rejectRequest(id));
  const handleUnfriend = () =>
    runFriendAction(() => friendAPI.removeFriend(id));

  const handleBlockToggle = () => {
    if (!profile) return;
    if (profile.relationship?.isBlocked) {
      return runFriendAction(() => userAPI.unblockUser(id));
    }
    if (
      !window.confirm(
        `Block @${profile.username}? This will also remove any friendship.`
      )
    ) {
      return;
    }
    return runFriendAction(() => userAPI.blockUser(id));
  };

  const handleShowMutualFriends = async () => {
    setIsMutualModalOpen(true);
    setMutualLoading(true);
    try {
      const res = await friendAPI.getMutualFriends(id);
      setMutualFriends(res.data || []);
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to load mutual friends"
      );
      setIsMutualModalOpen(false);
    } finally {
      setMutualLoading(false);
    }
  };

  const handleCommentUpdate = (whisperId, updatedComments) => {
    setWhispers((prev) =>
      prev.map((w) =>
        w._id === whisperId ? { ...w, comments: updatedComments } : w
      )
    );
  };

  const handleLike = async (whisperId) => {
    try {
      const res = await whisperAPI.likeWhisper(whisperId);
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId
            ? applyLikeUpdate(w, currentUser._id, res.data)
            : w
        )
      );
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to like whisper");
    }
  };

  const handleDislike = async (whisperId) => {
    try {
      const res = await whisperAPI.dislikeWhisper(whisperId);
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId
            ? applyDislikeUpdate(w, currentUser._id, res.data)
            : w
        )
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to dislike whisper"
      );
    }
  };

  const handleEditWhisper = async (whisperId, content) => {
    const res = await whisperAPI.updateWhisper(whisperId, content);
    setWhispers((prev) =>
      prev.map((w) => (w._id === whisperId ? res.data : w))
    );
  };

  const handleDeleteWhisper = async (whisperId) => {
    await whisperAPI.deleteWhisper(whisperId);
    setWhispers((prev) => prev.filter((w) => w._id !== whisperId));
    setProfile((prev) =>
      prev
        ? { ...prev, whisperCount: Math.max(0, (prev.whisperCount || 1) - 1) }
        : prev
    );
  };

  const handleSaveProfile = async (updatedData) => {
    const res = await userAPI.updateProfile(updatedData);
    setProfile((prev) => ({
      ...prev,
      username: res.data.username,
      bio: res.data.bio,
      avatar: res.data.avatar,
    }));
    updateUser({
      username: res.data.username,
      bio: res.data.bio,
      avatar: res.data.avatar,
    });
    setWhispers((prev) =>
      prev.map((w) => ({
        ...w,
        user: {
          ...w.user,
          username: res.data.username,
          avatar: res.data.avatar,
        },
      }))
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-foreground" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6">
        <Alert>
          <AlertDescription>User not found</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-4">
      <ProfileHeader
        profile={profile}
        isOwnProfile={isOwnProfile}
        onEditProfile={() => setIsEditModalOpen(true)}
        onShowMutualFriends={handleShowMutualFriends}
      />

      {actionError && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {!isOwnProfile && profile.relationship && (
        <div className="mb-6 flex flex-wrap gap-2.5">
          {profile.relationship.isBlocked ? (
            <Button
              variant="outline"
              onClick={handleBlockToggle}
              disabled={actionLoading}
            >
              Unblock User
            </Button>
          ) : (
            <>
              {profile.relationship.isFriend ? (
                <>
                  <Button asChild variant="sky">
                    <Link to={`/messages/${profile._id}`} className="gap-2">
                      <MessageSquare className="h-4 w-4" />
                      Message
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleUnfriend}
                    disabled={actionLoading}
                  >
                    Unfriend
                  </Button>
                </>
              ) : profile.relationship.hasIncomingRequest ? (
                <>
                  <Button
                    onClick={handleAcceptRequest}
                    disabled={actionLoading}
                  >
                    Accept Friend Request
                  </Button>
                  <Button
                    variant="outline"
                    onClick={handleRejectRequest}
                    disabled={actionLoading}
                  >
                    Reject
                  </Button>
                </>
              ) : profile.relationship.hasSentRequest ? (
                <Button
                  variant="secondary"
                  onClick={handleCancelRequest}
                  disabled={actionLoading}
                >
                  Cancel Request
                </Button>
              ) : (
                <Button onClick={handleSendRequest} disabled={actionLoading}>
                  Add Friend
                </Button>
              )}

              <Button
                variant="destructive"
                onClick={handleBlockToggle}
                disabled={actionLoading}
                className="gap-1.5"
              >
                <Ban className="h-4 w-4" />
                Block
              </Button>
            </>
          )}
        </div>
      )}

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        profile={profile}
        onSave={handleSaveProfile}
      />

      <Dialog open={isMutualModalOpen} onOpenChange={setIsMutualModalOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <span className="nb-pill px-3 py-0.5 text-[11px] bg-[var(--nb-sky)] w-fit mb-1">
              MUTUAL CIRCLE
            </span>
            <DialogTitle className="font-display text-xl font-extrabold">
              Mutual Friends
            </DialogTitle>
            <DialogDescription>
              Friends you share with @{profile.username}
            </DialogDescription>
          </DialogHeader>
          {mutualLoading ? (
            <div className="flex justify-center py-6">
              <Loader2 className="h-5 w-5 animate-spin" />
            </div>
          ) : mutualFriends.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No mutual friends found.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {mutualFriends.map((mf) => (
                <Link
                  key={mf._id}
                  to={`/profile/${mf._id}`}
                  onClick={() => setIsMutualModalOpen(false)}
                  className="flex items-center gap-3 p-2.5 rounded-xl border-2 border-[var(--nb-border-color)] bg-secondary hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] transition-colors"
                >
                  <UserAvatar
                    username={mf.username}
                    avatar={mf.avatar}
                    size="sm"
                  />
                  <span className="text-sm font-mono-label font-bold">
                    @{mf.username}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <div className="mb-4 flex items-center gap-2.5">
        <h2 className="font-display text-2xl font-extrabold text-foreground">
          {isOwnProfile ? "Your Whispers" : `@${profile.username}'s Whispers`}
        </h2>
      </div>

      {whispersLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-foreground" />
        </div>
      ) : whispersForbidden ? (
        <div className="nb-card-coral p-8 text-center space-y-2">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[var(--nb-butter)] text-[var(--nb-ink)] border-2 border-[var(--nb-ink)] shadow-[3px_3px_0_var(--nb-ink)] flex items-center justify-center mb-2">
            <Lock className="h-5 w-5" />
          </div>
          <p className="font-display text-lg font-extrabold text-foreground">
            {profile.relationship?.isBlocked
              ? `You have blocked @${profile.username}`
              : "Friends-only whispers"}
          </p>
          <p className="text-xs font-mono-label text-muted-foreground">
            {profile.relationship?.isBlocked
              ? "Unblock this user if you want to interact with them again."
              : `Become friends with @${profile.username} to view their whispers and comments.`}
          </p>
        </div>
      ) : whispers.length === 0 ? (
        <div className="nb-card p-8 text-center">
          <p className="font-mono-label text-sm text-muted-foreground">
            {isOwnProfile
              ? "You haven't posted any whispers yet"
              : "This friend hasn't posted any whispers yet"}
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
              onEdit={handleEditWhisper}
              onDelete={handleDeleteWhisper}
              currentUserId={currentUser._id}
              onCommentUpdate={handleCommentUpdate}
            />
          ))}

          {hasNext && (
            <div className="flex justify-center pt-2 pb-4">
              <Button
                variant="outline"
                onClick={() =>
                  fetchUserWhispers({ pageNum: page + 1, append: true })
                }
                disabled={loadingMore}
                className="gap-2"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  "Load more"
                )}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
