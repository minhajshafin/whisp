import { useState, useEffect, useContext } from "react";
import { useParams } from "react-router-dom";
import { AuthContext } from "@/context/AuthContext";
import axiosInstance from "@/api/axiosInstance";
import ProfileHeader from "@/components/ProfileHeader";
import WhisperCard from "@/components/WhisperCard";
import EditProfileModal from "@/components/EditProfileModal";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export default function Profile() {
  const { id } = useParams();
  const { user: currentUser } = useContext(AuthContext);
  const [profile, setProfile] = useState(null);
  const [whispers, setWhispers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [whispersLoading, setWhispersLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const isOwnProfile = currentUser?._id === id;

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await axiosInstance.get(`/users/${id}`);
        setProfile(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    const fetchUserWhispers = async () => {
      try {
        setWhispersLoading(true);
        const res = await axiosInstance.get(`/whispers/user/${id}`);
        setWhispers(res.data);
      } catch (err) {
        console.error("Failed to load whispers:", err);
      } finally {
        setWhispersLoading(false);
      }
    };

    if (id) {
      fetchProfile();
      fetchUserWhispers();
    }
  }, [id]);

  // Friend actions
  const refreshProfile = async () => {
    try {
      const res = await axiosInstance.get(`/users/${id}`);
      setProfile(res.data);
    } catch {}
  };

  const handleSendRequest = async () => {
    await axiosInstance.post("/friends/request", { receiverId: id });
    await refreshProfile();
  };

  const handleCancelRequest = async () => {
    await axiosInstance.post("/friends/cancel", { receiverId: id });
    await refreshProfile();
  };

  const handleAcceptRequest = async () => {
    await axiosInstance.post("/friends/accept", { senderId: id });
    await refreshProfile();
  };

  const handleRejectRequest = async () => {
    await axiosInstance.post("/friends/reject", { senderId: id });
    await refreshProfile();
  };

  const handleUnfriend = async () => {
    await axiosInstance.delete(`/friends/${id}`);
    await refreshProfile();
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
      const res = await axiosInstance.post(`/whispers/${whisperId}/like`);
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId
            ? {
                ...w,
                likes:
                  res.data.likeCount > w.likeCount
                    ? [...w.likes, currentUser._id]
                    : w.likes.filter((id) => id !== currentUser._id),
                dislikes: w.dislikes.filter((id) => id !== currentUser._id),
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
      setWhispers((prev) =>
        prev.map((w) =>
          w._id === whisperId
            ? {
                ...w,
                likes: w.likes.filter((id) => id !== currentUser._id),
                dislikes:
                  res.data.dislikeCount > w.dislikeCount
                    ? [...w.dislikes, currentUser._id]
                    : w.dislikes.filter((id) => id !== currentUser._id),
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

  const handleEditProfile = () => {
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async (updatedData) => {
    const res = await axiosInstance.put("/users/me", updatedData);
    // Update profile state with new data
    setProfile((prev) => ({
      ...prev,
      username: res.data.username,
      bio: res.data.bio,
    }));
    // Also update whispers to reflect new username
    setWhispers((prev) =>
      prev.map((w) => ({
        ...w,
        user: {
          ...w.user,
          username: res.data.username,
        },
      }))
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
    <div className="max-w-4xl mx-auto px-4 py-6">
      <ProfileHeader
        profile={profile}
        isOwnProfile={isOwnProfile}
        onEditProfile={handleEditProfile}
      />

      {!isOwnProfile && profile.relationship && (
        <div className="mb-6">
          {profile.relationship.isFriend ? (
            <Button variant="outline" onClick={handleUnfriend}>
              Unfriend
            </Button>
          ) : profile.relationship.hasIncomingRequest ? (
            <div className="flex gap-2">
              <Button onClick={handleAcceptRequest}>
                Accept Friend Request
              </Button>
              <Button variant="outline" onClick={handleRejectRequest}>
                Reject
              </Button>
            </div>
          ) : profile.relationship.hasSentRequest ? (
            <Button variant="outline" onClick={handleCancelRequest}>
              Cancel Request
            </Button>
          ) : (
            <Button
              onClick={handleSendRequest}
              disabled={profile.relationship.isBlocked}
            >
              Add Friend
            </Button>
          )}
        </div>
      )}

      <EditProfileModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        profile={profile}
        onSave={handleSaveProfile}
      />

      <div className="mb-4">
        <h2 className="text-xl font-semibold">
          {isOwnProfile ? "Your Whispers" : `${profile.username}'s Whispers`}
        </h2>
      </div>

      {whispersLoading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : whispers.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">
            {isOwnProfile
              ? "You haven't posted any whispers yet"
              : "This user hasn't posted any whispers yet"}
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
              currentUserId={currentUser._id}
              onCommentUpdate={handleCommentUpdate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
