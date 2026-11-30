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
    <Card className="mb-6 neo-card-dot">
      <CardContent className="pt-6">
        <div className="flex flex-col md:flex-row gap-6">
          <div className="shrink-0">
            <UserAvatar
              username={profile.username}
              avatar={profile.avatar}
              size="2xl"
            />
          </div>

          <div className="flex-1">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  @{profile.username}
                </h1>
                {profile.bio && (
                  <p className="text-muted-foreground mt-2">{profile.bio}</p>
                )}
              </div>
              {isOwnProfile && (
                <Button variant="outline" onClick={onEditProfile}>
                  Edit Profile
                </Button>
              )}
            </div>

            <div className="flex flex-wrap gap-6 text-sm text-foreground">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-muted-foreground" />
                <span>
                  <strong>{profile.whisperCount || 0}</strong>{" "}
                  {profile.whisperCount === 1 ? "Whisper" : "Whispers"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>
                  <strong>{profile.friendCount || 0}</strong>{" "}
                  {profile.friendCount === 1 ? "Friend" : "Friends"}
                </span>
              </div>
              {!isOwnProfile && profile.mutualFriendsWithRequester > 0 && (
                <button
                  type="button"
                  onClick={onShowMutualFriends}
                  className="flex items-center gap-2 text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
                >
                  <Users className="h-4 w-4" />
                  <span>
                    {profile.mutualFriendsWithRequester} mutual{" "}
                    {profile.mutualFriendsWithRequester === 1
                      ? "friend"
                      : "friends"}
                  </span>
                </button>
              )}
              {profile.createdAt && (
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-4 w-4" />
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
