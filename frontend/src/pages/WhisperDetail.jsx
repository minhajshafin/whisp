import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import * as whisperAPI from "@/api/whisperAPI";
import { applyLikeUpdate, applyDislikeUpdate } from "@/lib/whisperState";
import WhisperCard from "@/components/WhisperCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";

export default function WhisperDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [whisper, setWhisper] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await whisperAPI.getWhisperById(id);
        setWhisper(res.data);
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load whisper");
      } finally {
        setLoading(false);
      }
    };
    if (id) load();
  }, [id]);

  const handleLike = async (whisperId) => {
    setActionError("");
    try {
      const res = await whisperAPI.likeWhisper(whisperId);
      setWhisper((prev) =>
        prev ? applyLikeUpdate(prev, user._id, res.data) : prev
      );
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to like whisper");
    }
  };

  const handleDislike = async (whisperId) => {
    setActionError("");
    try {
      const res = await whisperAPI.dislikeWhisper(whisperId);
      setWhisper((prev) =>
        prev ? applyDislikeUpdate(prev, user._id, res.data) : prev
      );
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to dislike whisper"
      );
    }
  };

  const handleEdit = async (whisperId, content) => {
    const res = await whisperAPI.updateWhisper(whisperId, content);
    setWhisper(res.data);
  };

  const handleDelete = async (whisperId) => {
    await whisperAPI.deleteWhisper(whisperId);
    navigate("/timeline");
  };

  const handleCommentUpdate = (_whisperId, updatedComments) => {
    setWhisper((prev) =>
      prev ? { ...prev, comments: updatedComments } : prev
    );
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="mb-4">
        <Button asChild variant="ghost" size="sm" className="gap-1.5 px-2">
          <Link to="/timeline">
            <ArrowLeft className="h-4 w-4" />
            Back to Timeline
          </Link>
        </Button>
      </div>

      {actionError && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-primary" />
        </div>
      ) : error ? (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : whisper ? (
        <WhisperCard
          whisper={whisper}
          onLike={handleLike}
          onDislike={handleDislike}
          onEdit={handleEdit}
          onDelete={handleDelete}
          currentUserId={user._id}
          onCommentUpdate={handleCommentUpdate}
          defaultShowComments
        />
      ) : null}
    </div>
  );
}
