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

  // Sync latest profile from backend on mount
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
    <div className="max-w-2xl mx-auto px-4 py-8 space-y-6">
      <h1 className="text-2xl font-bold text-foreground">Settings</h1>

      {/* Theme */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Theme</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="max-w-xs space-y-2">
            <select
              aria-label="Theme"
              className="w-full px-3 py-2 border border-input rounded-md bg-background text-foreground text-sm"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
              <option value="system">System Default</option>
            </select>
            <p className="text-xs text-muted-foreground">
              Your preference is saved for future visits.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Profile */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleProfileSave} className="space-y-4">
            {user?.email && (
              <div className="space-y-1.5">
                <Label htmlFor="settings-email">Account Email</Label>
                <Input
                  id="settings-email"
                  value={user.email}
                  disabled
                  readOnly
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="settings-username">Username</Label>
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
              <Label htmlFor="settings-bio">Bio</Label>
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
              <Label htmlFor="settings-avatar">Avatar URL</Label>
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
              <p className="text-emerald-600 dark:text-emerald-400 text-sm">
                {profileMsg}
              </p>
            )}
            {profileErr && (
              <p className="text-red-600 dark:text-red-400 text-sm">
                {profileErr}
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Change Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="current-password">Current Password</Label>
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
              <Label htmlFor="new-password">New Password</Label>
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
              <Label htmlFor="confirm-password">Confirm New Password</Label>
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
              <p className="text-emerald-600 dark:text-emerald-400 text-sm">
                {pwMsg}
              </p>
            )}
            {pwErr && (
              <p className="text-red-600 dark:text-red-400 text-sm">{pwErr}</p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Blocked Users */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Blocked Users</CardTitle>
        </CardHeader>
        <CardContent>
          {blockedErr && (
            <p className="text-red-600 dark:text-red-400 text-sm mb-3">
              {blockedErr}
            </p>
          )}
          {blockedLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : blockedUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              You haven&apos;t blocked anyone.
            </p>
          ) : (
            <div className="space-y-2">
              {blockedUsers.map((blocked) => (
                <div
                  key={blocked._id}
                  className="flex items-center justify-between p-2.5 rounded-md border border-border"
                >
                  <div className="flex items-center gap-2.5">
                    <UserAvatar
                      username={blocked.username}
                      avatar={blocked.avatar}
                      size="sm"
                    />
                    <span className="text-sm font-medium">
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
      <Card className="border-red-300 dark:border-red-900/60">
        <CardHeader>
          <CardTitle className="text-lg text-red-600 dark:text-red-400">
            Danger Zone
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Button
            variant="destructive"
            onClick={handleDeleteAccount}
            disabled={deleteLoading}
          >
            {deleteLoading ? "Deleting..." : "Delete Account"}
          </Button>
          {deleteErr && (
            <p className="text-red-600 dark:text-red-400 text-sm">
              {deleteErr}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            This action is irreversible and removes your account, whispers, and
            messages.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
