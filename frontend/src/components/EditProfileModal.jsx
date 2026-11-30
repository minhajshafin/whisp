import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export default function EditProfileModal({ isOpen, onClose, profile, onSave }) {
  const [formData, setFormData] = useState({
    username: "",
    bio: "",
    avatar: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (profile) {
      setFormData({
        username: profile.username || "",
        bio: profile.bio || "",
        avatar: profile.avatar || "",
      });
    }
  }, [profile]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedUsername = formData.username.trim();
    if (!trimmedUsername) {
      setError("Username is required");
      return;
    }
    if (trimmedUsername.length < 3) {
      setError("Username must be at least 3 characters");
      return;
    }
    if (trimmedUsername.length > 32) {
      setError("Username must be 32 characters or less");
      return;
    }
    if (formData.bio && formData.bio.trim().length > 160) {
      setError("Bio must be 160 characters or less");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        username: trimmedUsername,
        bio: formData.bio.trim(),
        avatar: formData.avatar.trim(),
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update profile");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setError("");
    setFormData({
      username: profile?.username || "",
      bio: profile?.bio || "",
      avatar: profile?.avatar || "",
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleCancel}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <span className="nb-pill px-3 py-0.5 text-[11px] bg-[var(--nb-butter)] w-fit mb-1">
            EDIT PROFILE
          </span>
          <DialogTitle className="font-display text-2xl font-extrabold">
            Update your details
          </DialogTitle>
          <DialogDescription>
            Update your profile information visible to your friends.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label
              htmlFor="username"
              className="font-mono-label text-xs font-bold uppercase"
            >
              Username <span className="text-[var(--nb-coral)]">*</span>
            </Label>
            <Input
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              placeholder="Enter your username"
              disabled={isSubmitting}
              maxLength={32}
              required
            />
            <p className="text-xs font-mono-label text-muted-foreground">
              {formData.username.length}/32 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="bio"
              className="font-mono-label text-xs font-bold uppercase"
            >
              Bio
            </Label>
            <Textarea
              id="bio"
              name="bio"
              value={formData.bio}
              onChange={handleChange}
              placeholder="Tell your friends about yourself..."
              disabled={isSubmitting}
              maxLength={160}
              rows={3}
              className="resize-none"
            />
            <p className="text-xs font-mono-label text-muted-foreground">
              {formData.bio.length}/160 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="avatar"
              className="font-mono-label text-xs font-bold uppercase"
            >
              Avatar URL
            </Label>
            <Input
              id="avatar"
              name="avatar"
              type="url"
              value={formData.avatar}
              onChange={handleChange}
              placeholder="https://..."
              disabled={isSubmitting}
              maxLength={500}
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
