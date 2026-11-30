import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useSocket } from "@/hooks/useSocket";
import * as authAPI from "@/api/authAPI";
import * as userAPI from "@/api/userAPI";
import UserAvatar from "@/components/UserAvatar";
import whispMascot from "@/assets/whisp-mascot.png";
import { formatDistanceToNow } from "date-fns";
import {
  Search,
  User,
  LogOut,
  Settings as SettingsIcon,
  Users,
  MessageSquare,
  Bell,
} from "lucide-react";

const NOTIFICATION_LABELS = {
  friend_request: "sent you a friend request",
  friend_accepted: "accepted your friend request",
  whisper_like: "liked your whisper",
  comment: "commented on your whisper",
  reply: "replied to a comment",
  comment_like: "liked your comment",
  reply_like: "liked your reply",
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const {
    totalUnreadMessages,
    notifications,
    unreadNotifications,
    pendingFriendRequests,
    markNotificationRead,
    markAllNotificationsRead,
    clearAllNotifications,
  } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);

  const searchBoxRef = useRef(null);
  const notifBoxRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (notifBoxRef.current && !notifBoxRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Clear local session even if server token is already expired
    } finally {
      logout();
      navigate("/login");
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = (searchQuery || "").trim();
    if (!query) return;

    setSearchError("");
    setIsSearching(true);
    setShowDropdown(false);

    try {
      const res = await userAPI.searchUsers(query);
      const matches = res.data || [];
      if (matches.length === 1) {
        navigate(`/profile/${matches[0]._id}`);
        setSearchQuery("");
        setSearchResults([]);
      } else if (matches.length > 1) {
        setSearchResults(matches);
        setShowDropdown(true);
      } else if (/^[a-f\d]{24}$/i.test(query)) {
        navigate(`/profile/${query}`);
        setSearchQuery("");
      } else {
        setSearchResults([]);
        setSearchError("No users found");
        setTimeout(() => setSearchError(""), 3000);
      }
    } catch (err) {
      setSearchError(err.response?.data?.message || "Search failed");
      setTimeout(() => setSearchError(""), 3000);
    } finally {
      setIsSearching(false);
    }
  };

  const selectResult = (userId) => {
    setShowDropdown(false);
    setSearchQuery("");
    setSearchResults([]);
    navigate(`/profile/${userId}`);
  };

  const handleNotificationClick = async (notif) => {
    setShowNotifications(false);
    if (!notif.read) {
      await markNotificationRead(notif._id, true);
    }
    if (notif.whisper) {
      navigate(`/whispers/${notif.whisper}`);
    } else if (notif.type === "friend_request") {
      navigate("/friends?tab=requests");
    } else if (notif.actor?._id) {
      navigate(`/profile/${notif.actor._id}`);
    }
  };

  return (
    <nav className="sticky top-0 z-50 px-3 sm:px-4 pt-3 sm:pt-4">
      <div className="neo-glass-navbar max-w-6xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3">
        <div className="flex flex-wrap justify-between items-center gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-zinc-950 border border-zinc-800 p-1 shrink-0 transition-transform group-hover:-rotate-6">
              <img
                src={whispMascot}
                alt=""
                width={24}
                height={24}
                className="w-full h-full object-contain"
              />
            </span>
            <span className="text-xl sm:text-2xl font-semibold text-neo-primary transition-all">
              Whisp
            </span>
          </Link>

          {/* Navigation & Search */}
          <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
            {user && (
              <>
                {/* Search Bar */}
                <div
                  ref={searchBoxRef}
                  className="relative order-last sm:order-none w-full sm:w-auto"
                >
                  <form onSubmit={handleSearch} className="flex items-center">
                    <div className="relative w-full sm:w-52 md:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neo-muted" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Find friends..."
                        aria-label="Search users"
                        className="pl-9 pr-3 py-1.5 w-full neo-input text-neo-primary placeholder:text-neo-muted"
                        disabled={isSearching}
                      />
                    </div>
                  </form>
                  {searchError && (
                    <div className="absolute top-full left-0 mt-2 px-3 py-2 bg-red-50 dark:bg-red-950/80 text-red-600 dark:text-red-400 text-xs rounded-lg border border-red-200 dark:border-red-900 z-50">
                      {searchError}
                    </div>
                  )}
                  {showDropdown && searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-lg shadow-lg overflow-hidden z-50">
                      {searchResults.map((match) => (
                        <button
                          key={match._id}
                          type="button"
                          onClick={() => selectResult(match._id)}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-left text-xs hover:bg-muted transition-colors"
                        >
                          <UserAvatar
                            username={match.username}
                            avatar={match.avatar}
                            size="xs"
                          />
                          <span className="font-medium text-foreground truncate">
                            @{match.username}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Navigation Links */}
                <div className="flex items-center gap-1 flex-wrap">
                  <Link
                    to="/timeline"
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-full transition-all text-neo-secondary relative ${
                      location.pathname === "/timeline" ||
                      location.pathname === "/"
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    Timeline
                  </Link>
                  <Link
                    to="/friends"
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 text-neo-secondary relative ${
                      location.pathname.startsWith("/friends")
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Friends</span>
                    {pendingFriendRequests > 0 && (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-amber-600 text-white text-[10px] font-semibold leading-4">
                        {pendingFriendRequests > 99
                          ? "99+"
                          : pendingFriendRequests}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/messages"
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 text-neo-secondary relative ${
                      location.pathname.startsWith("/messages")
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Messages</span>
                    {totalUnreadMessages > 0 && (
                      <span
                        data-testid="unread-messages-badge"
                        className="ml-0.5 px-1.5 py-0.2 rounded-full bg-violet-600 text-white text-[10px] font-semibold leading-4"
                      >
                        {totalUnreadMessages > 99 ? "99+" : totalUnreadMessages}
                      </span>
                    )}
                  </Link>

                  {/* Notifications Bell */}
                  <div ref={notifBoxRef} className="relative">
                    <button
                      type="button"
                      aria-label="Notifications"
                      onClick={() => setShowNotifications((prev) => !prev)}
                      className="relative p-1.5 rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-all"
                    >
                      <Bell className="h-3.5 w-3.5 text-neo-muted" />
                      {unreadNotifications > 0 && (
                        <span
                          data-testid="unread-notifications-badge"
                          className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-red-600 text-white text-[9px] font-bold flex items-center justify-center"
                        >
                          {unreadNotifications > 9 ? "9+" : unreadNotifications}
                        </span>
                      )}
                    </button>

                    {showNotifications && (
                      <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-card border border-border rounded-lg shadow-xl overflow-hidden z-50">
                        <div className="flex items-center justify-between px-3 py-2.5 border-b border-border">
                          <span className="text-xs font-semibold text-foreground">
                            Notifications
                          </span>
                          <div className="flex items-center gap-2 text-[11px]">
                            {unreadNotifications > 0 && (
                              <button
                                type="button"
                                onClick={markAllNotificationsRead}
                                className="text-violet-600 dark:text-violet-400 hover:underline"
                              >
                                Mark all read
                              </button>
                            )}
                            {notifications.length > 0 && (
                              <button
                                type="button"
                                onClick={clearAllNotifications}
                                className="text-muted-foreground hover:text-foreground"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-border">
                          {notifications.length === 0 ? (
                            <p className="text-xs text-muted-foreground text-center py-6">
                              No notifications yet
                            </p>
                          ) : (
                            notifications.map((notif) => (
                              <button
                                key={notif._id}
                                type="button"
                                onClick={() => handleNotificationClick(notif)}
                                className={`w-full flex items-start gap-2.5 px-3 py-2.5 text-left hover:bg-muted transition-colors ${
                                  !notif.read ? "bg-violet-50/40 dark:bg-violet-950/20" : ""
                                }`}
                              >
                                <UserAvatar
                                  username={notif.actor?.username}
                                  avatar={notif.actor?.avatar}
                                  size="xs"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-foreground leading-snug">
                                    <span className="font-semibold">
                                      @{notif.actor?.username || "someone"}
                                    </span>{" "}
                                    {NOTIFICATION_LABELS[notif.type] ||
                                      notif.type}
                                  </p>
                                  {notif.message && (
                                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                      {notif.message}
                                    </p>
                                  )}
                                  <p className="text-[10px] text-muted-foreground mt-0.5">
                                    {notif.createdAt
                                      ? formatDistanceToNow(
                                          new Date(notif.createdAt),
                                          { addSuffix: true }
                                        )
                                      : ""}
                                  </p>
                                </div>
                                {!notif.read && (
                                  <span className="w-2 h-2 rounded-full bg-violet-600 mt-1 shrink-0" />
                                )}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <Link
                    to={`/profile/${user._id}`}
                    className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 text-neo-secondary relative ${
                      location.pathname === `/profile/${user._id}`
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span className="max-w-[90px] truncate">
                      {user.username}
                    </span>
                  </Link>
                  <Link
                    to="/settings"
                    aria-label="Settings"
                    className={`p-1.5 rounded-full transition-all relative ${
                      location.pathname === "/settings"
                        ? "nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <SettingsIcon
                      className={`h-3.5 w-3.5 ${
                        location.pathname === "/settings"
                          ? "text-zinc-900 dark:text-zinc-100"
                          : "text-neo-muted"
                      }`}
                    />
                  </Link>
                  <button
                    onClick={handleLogout}
                    aria-label="Log out"
                    title="Log out"
                    className="p-1.5 rounded-full hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 transition-all"
                  >
                    <LogOut className="h-3.5 w-3.5 text-neo-muted" />
                  </button>
                </div>
              </>
            )}
            {!user && (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-4 py-1.5 text-xs font-medium rounded-full hover:bg-zinc-100 dark:hover:bg-zinc-900 transition-all text-neo-secondary"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-xs font-medium rounded-full accent-bg text-white hover:opacity-90 transition-all btn-neo glow-hover"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
