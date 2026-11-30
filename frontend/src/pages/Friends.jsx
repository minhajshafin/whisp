import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import * as friendAPI from "@/api/friendAPI";
import * as userAPI from "@/api/userAPI";
import { useSocket } from "@/hooks/useSocket";
import UserAvatar from "@/components/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Loader2,
  Users,
  UserPlus,
  UserMinus,
  MessageSquare,
  Search,
} from "lucide-react";

export default function Friends() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshFriendRequestsCount } = useSocket();
  const initialTab = searchParams.get("tab");
  const validTab = ["friends", "incoming", "outgoing"].includes(initialTab)
    ? initialTab
    : initialTab === "requests"
    ? "incoming"
    : "friends";
  const [activeTab, setActiveTab] = useState(validTab);

  useEffect(() => {
    const param = searchParams.get("tab");
    if (param === "requests" || param === "incoming") setActiveTab("incoming");
    else if (param === "outgoing") setActiveTab("outgoing");
    else if (param === "friends") setActiveTab("friends");
  }, [searchParams]);

  const changeTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === "friends" ? {} : { tab });
  };
  const [friends, setFriends] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  // Find friends search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchDone, setSearchDone] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    try {
      setLoading(true);
      setError("");
      const [friendsRes, incomingRes, outgoingRes] = await Promise.all([
        friendAPI.getFriends(),
        friendAPI.getIncomingRequests(),
        friendAPI.getOutgoingRequests(),
      ]);
      setFriends(friendsRes.data);
      setIncomingRequests(incomingRes.data);
      setOutgoingRequests(outgoingRes.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load friends data");
    } finally {
      setLoading(false);
    }
  };

  const handleFindUsers = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setActionError("");
    setSearching(true);
    try {
      const res = await userAPI.searchUsers(q);
      setSearchResults(res.data || []);
      setSearchDone(true);
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to search users");
    } finally {
      setSearching(false);
    }
  };

  const handleSendRequestFromSearch = async (targetUser) => {
    setActionError("");
    try {
      await friendAPI.sendRequest(targetUser._id);
      setOutgoingRequests((prev) => [...prev, targetUser]);
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to send request");
    }
  };

  const handleUnfriend = async (friendId) => {
    setActionError("");
    try {
      await friendAPI.removeFriend(friendId);
      setFriends((prev) => prev.filter((f) => f._id !== friendId));
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to remove friend");
    }
  };

  const handleAcceptRequest = async (senderId) => {
    setActionError("");
    try {
      await friendAPI.acceptRequest(senderId);
      setIncomingRequests((prev) => prev.filter((r) => r._id !== senderId));
      const res = await friendAPI.getFriends();
      setFriends(res.data);
      refreshFriendRequestsCount();
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to accept friend request"
      );
    }
  };

  const handleRejectRequest = async (senderId) => {
    setActionError("");
    try {
      await friendAPI.rejectRequest(senderId);
      setIncomingRequests((prev) => prev.filter((r) => r._id !== senderId));
      refreshFriendRequestsCount();
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to reject friend request"
      );
    }
  };

  const handleCancelRequest = async (receiverId) => {
    setActionError("");
    try {
      await friendAPI.cancelRequest(receiverId);
      setOutgoingRequests((prev) => prev.filter((r) => r._id !== receiverId));
    } catch (err) {
      setActionError(
        err.response?.data?.message || "Failed to cancel friend request"
      );
    }
  };

  const friendIds = new Set(friends.map((f) => f._id));
  const incomingIds = new Set(incomingRequests.map((r) => r._id));
  const outgoingIds = new Set(outgoingRequests.map((r) => r._id));

  const renderUserCard = (person, actions) => (
    <div
      key={person._id}
      className="flex items-center justify-between gap-3 p-4 bg-card text-card-foreground border border-border rounded-lg hover:shadow-sm transition-shadow"
    >
      <Link
        to={`/profile/${person._id}`}
        className="flex items-center gap-3 flex-1 min-w-0"
      >
        <UserAvatar
          username={person.username}
          avatar={person.avatar}
          size="xl"
        />
        <div className="min-w-0">
          <h3 className="font-semibold text-foreground truncate">
            @{person.username}
          </h3>
          <p className="text-xs text-muted-foreground">View profile</p>
        </div>
      </Link>
      <div className="flex gap-2 shrink-0">{actions}</div>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6">
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6">
      <h1 className="text-3xl font-bold mb-6 text-foreground">Friends</h1>

      {/* Search to add friends */}
      <form onSubmit={handleFindUsers} className="flex gap-2 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by username to add a friend..."
            className="pl-9"
          />
        </div>
        <Button type="submit" disabled={searching || !searchQuery.trim()}>
          {searching ? "Searching..." : "Find"}
        </Button>
      </form>

      {searchDone && (
        <div className="mb-8 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
              Search Results ({searchResults.length})
            </h2>
            <button
              type="button"
              onClick={() => {
                setSearchDone(false);
                setSearchResults([]);
                setSearchQuery("");
              }}
              className="text-xs text-muted-foreground hover:text-foreground underline"
            >
              Clear
            </button>
          </div>
          {searchResults.length === 0 ? (
            <p className="text-sm text-muted-foreground py-2">
              No matching users found.
            </p>
          ) : (
            <div className="space-y-2">
              {searchResults.map((person) =>
                renderUserCard(
                  person,
                  friendIds.has(person._id) ? (
                    <Button asChild size="sm" variant="outline">
                      <Link to={`/messages/${person._id}`}>Message</Link>
                    </Button>
                  ) : incomingIds.has(person._id) ? (
                    <Button
                      size="sm"
                      onClick={() => handleAcceptRequest(person._id)}
                    >
                      Accept
                    </Button>
                  ) : outgoingIds.has(person._id) ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleCancelRequest(person._id)}
                    >
                      Requested
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      onClick={() => handleSendRequestFromSearch(person)}
                    >
                      Add Friend
                    </Button>
                  )
                )
              )}
            </div>
          )}
        </div>
      )}

      {actionError && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-border overflow-x-auto">
        <button
          onClick={() => changeTab("friends")}
          className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === "friends"
              ? "text-foreground border-b-2 border-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Friends ({friends.length})
          </div>
        </button>
        <button
          onClick={() => changeTab("incoming")}
          className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === "incoming"
              ? "text-foreground border-b-2 border-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            <UserPlus className="w-4 h-4" />
            Requests ({incomingRequests.length})
          </div>
        </button>
        <button
          onClick={() => changeTab("outgoing")}
          className={`px-4 py-2 font-medium transition-colors whitespace-nowrap ${
            activeTab === "outgoing"
              ? "text-foreground border-b-2 border-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <div className="flex items-center gap-2">
            <UserMinus className="w-4 h-4" />
            Sent ({outgoingRequests.length})
          </div>
        </button>
      </div>

      {/* Content */}
      <div className="space-y-3">
        {activeTab === "friends" && (
          <>
            {friends.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No friends yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Search above to find friends and build your circle
                </p>
              </div>
            ) : (
              friends.map((friend) =>
                renderUserCard(
                  friend,
                  <>
                    <Button asChild size="sm" variant="secondary" className="gap-1.5">
                      <Link to={`/messages/${friend._id}`}>
                        <MessageSquare className="h-3.5 w-3.5" />
                        Message
                      </Link>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUnfriend(friend._id)}
                    >
                      Unfriend
                    </Button>
                  </>
                )
              )
            )}
          </>
        )}

        {activeTab === "incoming" && (
          <>
            {incomingRequests.length === 0 ? (
              <div className="text-center py-12">
                <UserPlus className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">No incoming requests</p>
              </div>
            ) : (
              incomingRequests.map((request) =>
                renderUserCard(
                  request,
                  <>
                    <Button
                      size="sm"
                      onClick={() => handleAcceptRequest(request._id)}
                    >
                      Accept
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRejectRequest(request._id)}
                    >
                      Reject
                    </Button>
                  </>
                )
              )
            )}
          </>
        )}

        {activeTab === "outgoing" && (
          <>
            {outgoingRequests.length === 0 ? (
              <div className="text-center py-12">
                <UserMinus className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
                <p className="text-muted-foreground">
                  No pending sent requests
                </p>
              </div>
            ) : (
              outgoingRequests.map((request) =>
                renderUserCard(
                  request,
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCancelRequest(request._id)}
                  >
                    Cancel
                  </Button>
                )
              )
            )}
          </>
        )}
      </div>
    </div>
  );
}
