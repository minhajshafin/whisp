import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/themeContext";
import * as userAPI from "@/api/userAPI";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sun, Moon, Monitor } from "lucide-react";

const THEME_OPTIONS = [
  { value: "light", label: "Daylight Paper", icon: Sun, tone: "bg-[var(--nb-butter)]" },
  { value: "dark", label: "Midnight Club", icon: Moon, tone: "bg-[var(--nb-lavender)]" },
  { value: "system", label: "System Default", icon: Monitor, tone: "bg-[var(--nb-sky)]" },
];

export default function Settings() {
  const { user, logout, updateUser } = useAuth();
  const { theme, setTheme } = useTheme();

  // Profile
  const [profile, setProfile] = useState({
    username: user?.username || "",
    bio: user?.bio || "",
    avatar: user?.avatar || "",
  });
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    if (!user?._id) return;
    userAPI
      .getUserProfile(user._id)
      .then((res) => {
        setProfile({
          username: res.data.username || "",
          bio: res.data.bio || "",
          avatar: res.data.avatar || "",
        });
      })
      .catch(() => {});
  }, [user?._id]);

  // Password
  const [passwords, setPasswords] = useState({
    current: "",
    new: "",
    confirm: "",
  });
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [pwLoading, setPwLoading] = useState(false);

  // Blocked users
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockedLoading, setBlockedLoading] = useState(true);
  const [blockedErr, setBlockedErr] = useState("");

  useEffect(() => {
    const loadBlocked = async () => {
      try {
        const res = await userAPI.getBlockedUsers();
        setBlockedUsers(res.data || []);
      } catch (err) {
        setBlockedErr(
          err.response?.data?.message || "Failed to load blocked users"
        );
      } finally {
        setBlockedLoading(false);
      }
    };
    loadBlocked();
  }, []);

  // Danger zone
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [deleteErr, setDeleteErr] = useState("");

  const handleProfileChange = (e) => {
    setProfile((p) => ({ ...p, [e.target.name]: e.target.value }));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileLoading(true);
    setProfileMsg("");
    setProfileErr("");
    try {
      const res = await userAPI.updateProfile({
        username: profile.username.trim(),
        bio: profile.bio.trim(),
        avatar: profile.avatar.trim(),
      });
      updateUser({
        username: res.data.username,
        bio: res.data.bio,
        avatar: res.data.avatar,
      });
      setProfile({
        username: res.data.username || "",
        bio: res.data.bio || "",
        avatar: res.data.avatar || "",
      });
      setProfileMsg("Profile updated!");
    } catch (err) {
      setProfileErr(err.response?.data?.message || "Failed to update profile");
    } finally {
      setProfileLoading(false);
      setTimeout(() => setProfileMsg(""), 2500);
    }
  };

  const handlePasswordChange = (e) => {
    setPasswords((p) => ({ ...p, [e.target.name]: e.target.value }));
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPwLoading(true);
    setPwMsg("");
    setPwErr("");
    if (passwords.new !== passwords.confirm) {
      setPwErr("Passwords do not match");
      setPwLoading(false);
      return;
    }
    try {
      await userAPI.changePassword(passwords.current, passwords.new);
      setPwMsg("Password changed. Please log in again.");
      setPasswords({ current: "", new: "", confirm: "" });
      logout();
    } catch (err) {
      setPwErr(err.response?.data?.message || "Failed to change password");
    } finally {
      setPwLoading(false);
    }
  };

  const handleUnblock = async (userId) => {
    setBlockedErr("");
    try {
      await userAPI.unblockUser(userId);
      setBlockedUsers((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      setBlockedErr(err.response?.data?.message || "Failed to unblock user");
    }
  };

  const handleDeleteAccount = async () => {
    if (!window.confirm("Are you sure? This cannot be undone.")) return;
    setDeleteLoading(true);
    setDeleteErr("");
    try {
      await userAPI.deleteAccount();
      logout();
    } catch (err) {
      setDeleteErr(err.response?.data?.message || "Failed to delete account");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-4 space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="font-display text-3xl font-extrabold text-foreground">
          Settings
        </h1>
        <span className="nb-pill px-3 py-1 text-xs bg-[var(--nb-butter)]">
          PREFERENCES
        </span>
      </div>

      {/* Theme */}
      <Card className="shadow-[7px_7px_0_var(--nb-butter)]">
        <CardHeader>
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-mint)] w-fit">
            APPEARANCE
          </span>
          <CardTitle className="font-display text-xl font-extrabold">
            Theme
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div
            className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            role="group"
            aria-label="Theme"
          >
            {THEME_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const isSelected = theme === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setTheme(opt.value)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border-2 font-mono-label text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? `${opt.tone} text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[3px_3px_0_var(--nb-ink)]`
                      : "bg-secondary text-secondary-foreground border-[var(--nb-border-color)] hover:bg-[var(--nb-butter)]/60 hover:text-[var(--nb-ink)]"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs font-mono-label text-muted-foreground">
            Your preference is saved for future visits.
          </p>
        </CardContent>
      </Card>

      {/* Profile */}
      <Card className="shadow-[7px_7px_0_var(--nb-sky)]">
        <CardHeader>
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-sky)] w-fit">
            IDENTITY
          </span>
          <CardTitle className="font-display text-xl font-extrabold">
            Profile
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-4">
            {user?.email && (
              <div className="space-y-1.5">
                <Label
                  htmlFor="settings-email"
                  className="font-mono-label text-xs font-bold uppercase"
                >
                  Account Email
                </Label>
                <Input
                  id="settings-email"
                  value={user.email}
                  disabled
                  readOnly
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label
                htmlFor="settings-username"
                className="font-mono-label text-xs font-bold uppercase"
              >
                Username
              </Label>
              <Input
                id="settings-username"
                name="username"
                value={profile.username}
                onChange={handleProfileChange}
                minLength={3}
                maxLength={32}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="settings-bio"
                className="font-mono-label text-xs font-bold uppercase"
              >
                Bio
              </Label>
              <Textarea
                id="settings-bio"
                name="bio"
                value={profile.bio}
                onChange={handleProfileChange}
                maxLength={160}
                rows={2}
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="settings-avatar"
                className="font-mono-label text-xs font-bold uppercase"
              >
                Avatar URL
              </Label>
              <Input
                id="settings-avatar"
                name="avatar"
                type="url"
                value={profile.avatar}
                onChange={handleProfileChange}
                placeholder="https://..."
                maxLength={500}
              />
            </div>
            <Button type="submit" disabled={profileLoading}>
              {profileLoading ? "Saving..." : "Save Profile"}
            </Button>
            {profileMsg && (
              <p className="nb-pill px-3 py-1 text-xs bg-[var(--nb-mint)]">
                {profileMsg}
              </p>
            )}
            {profileErr && (
              <p className="nb-pill px-3 py-1 text-xs bg-[var(--nb-coral)]">
                {profileErr}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="shadow-[7px_7px_0_var(--nb-lavender)]">
        <CardHeader>
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-lavender)] w-fit">
            SECURITY
          </span>
          <CardTitle className="font-display text-xl font-extrabold">
            Change Password
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label
                htmlFor="current-password"
                className="font-mono-label text-xs font-bold uppercase"
              >
                Current Password
              </Label>
              <Input
                id="current-password"
                name="current"
                type="password"
                value={passwords.current}
                onChange={handlePasswordChange}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="new-password"
                className="font-mono-label text-xs font-bold uppercase"
              >
                New Password
              </Label>
              <Input
                id="new-password"
                name="new"
                type="password"
                value={passwords.new}
                onChange={handlePasswordChange}
                minLength={6}
                maxLength={64}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="confirm-password"
                className="font-mono-label text-xs font-bold uppercase"
              >
                Confirm New Password
              </Label>
              <Input
                id="confirm-password"
                name="confirm"
                type="password"
                value={passwords.confirm}
                onChange={handlePasswordChange}
                required
              />
            </div>
            <Button type="submit" disabled={pwLoading}>
              {pwLoading ? "Saving..." : "Change Password"}
            </Button>
            {pwMsg && (
              <p className="nb-pill px-3 py-1 text-xs bg-[var(--nb-mint)]">
                {pwMsg}
              </p>
            )}
            {pwErr && (
              <p className="nb-pill px-3 py-1 text-xs bg-[var(--nb-coral)]">
                {pwErr}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Blocked Users */}
      <Card>
        <CardHeader>
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-peach)] w-fit">
            MODERATION
          </span>
          <CardTitle className="font-display text-xl font-extrabold">
            Blocked Users
          </CardTitle>
        </CardHeader>
        <CardContent>
          {blockedErr && (
            <p className="nb-pill px-3 py-1 text-xs bg-[var(--nb-coral)] mb-3">
              {blockedErr}
            </p>
          )}
          {blockedLoading ? (
            <p className="text-xs font-mono-label text-muted-foreground">
              Loading...
            </p>
          ) : blockedUsers.length === 0 ? (
            <p className="text-xs font-mono-label text-muted-foreground">
              You haven&apos;t blocked anyone.
            </p>
          ) : (
            <div className="space-y-2.5">
              {blockedUsers.map((blocked) => (
                <div
                  key={blocked._id}
                  className="flex items-center justify-between p-3 rounded-xl border-2 border-[var(--nb-border-color)] bg-secondary"
                >
                  <div className="flex items-center gap-2.5">
                    <UserAvatar
                      username={blocked.username}
                      avatar={blocked.avatar}
                      size="sm"
                    />
                    <span className="text-sm font-mono-label font-bold">
                      @{blocked.username}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleUnblock(blocked._id)}
                  >
                    Unblock
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Danger Zone */}
      <Card className="border-[var(--nb-coral)] shadow-[7px_7px_0_var(--nb-coral)]">
        <CardHeader>
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-[var(--nb-coral)] w-fit">
            DANGER ZONE
          </span>
          <CardTitle className="font-display text-xl font-extrabold">
            Delete Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          <Button
            variant="destructive"
            onClick={handleDeleteAccount}
            disabled={deleteLoading}
          >
            {deleteLoading ? "Deleting..." : "Delete Account"}
          </Button>
          {deleteErr && (
            <p className="nb-pill px-3 py-1 text-xs bg-[var(--nb-coral)]">
              {deleteErr}
            </p>
          )}
          <p className="text-xs font-mono-label text-muted-foreground">
            This action is irreversible and removes your account, whispers, and
            messages.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
