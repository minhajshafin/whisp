import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import UserAvatar from "@/components/UserAvatar";
import { Calendar, Users, MessageSquare } from "lucide-react";
import { format } from "date-fns";

export default function ProfileHeader({
  profile,
  isOwnProfile,
  onEditProfile,
  onShowMutualFriends,
}) {
  return (
    <Card className="mb-6 shadow-[8px_8px_0_var(--nb-lavender)]">
      <CardContent className="pt-0">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="shrink-0">
            <UserAvatar
              username={profile.username}
              avatar={profile.avatar}
              size="2xl"
            />
          </div>

          <div className="flex-1 min-w-0 w-full">
            <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
              <div className="min-w-0">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-foreground truncate">
                  @{profile.username}
                </h1>
                {profile.bio && (
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {profile.bio}
                  </p>
                )}
              </div>
              {isOwnProfile && (
                <Button variant="secondary" onClick={onEditProfile}>
                  Edit Profile
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5 text-xs">
              <div className="nb-pill px-3 py-1.5 bg-[var(--nb-butter)]">
                <MessageSquare className="h-3.5 w-3.5" />
                <span>
                  <strong>{profile.whisperCount || 0}</strong>{" "}
                  {profile.whisperCount === 1 ? "Whisper" : "Whispers"}
                </span>
              </div>

              <div className="nb-pill px-3 py-1.5 bg-[var(--nb-mint)]">
                <Users className="h-3.5 w-3.5" />
                <span>
                  <strong>{profile.friendCount || 0}</strong>{" "}
                  {profile.friendCount === 1 ? "Friend" : "Friends"}
                </span>
              </div>

              {!isOwnProfile && profile.mutualFriendsWithRequester > 0 && (
                <button
                  type="button"
                  onClick={onShowMutualFriends}
                  className="nb-pill px-3 py-1.5 bg-[var(--nb-sky)] shadow-[2px_2px_0_var(--nb-ink)] hover:-translate-x-px hover:-translate-y-px transition-transform cursor-pointer"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    {profile.mutualFriendsWithRequester} mutual{" "}
                    {profile.mutualFriendsWithRequester === 1
                      ? "friend"
                      : "friends"}
                  </span>
                </button>
              )}

              {profile.createdAt && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-[var(--nb-border-color)] bg-secondary text-secondary-foreground font-mono-label font-bold">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    Joined {format(new Date(profile.createdAt), "MMMM yyyy")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
