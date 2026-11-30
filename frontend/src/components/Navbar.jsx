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

  const navPillClass = (isActive) =>
    `px-3 py-1.5 text-xs font-mono-label font-bold rounded-full border-2 transition-[translate,box-shadow,background-color,color,border-color] duration-150 flex items-center gap-1.5 ${
      isActive
        ? "bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-mint)] shadow-[2px_2px_0_var(--nb-coral)]"
        : "text-[var(--nb-cream)] border-transparent hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-butter)] hover:-translate-y-px"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-[var(--nb-ink)] text-[var(--nb-cream)] border-b-[3px] border-[var(--nb-ink)] dark:border-[var(--nb-butter)]">
      <nav
        aria-label="Primary"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5"
      >
        <div className="flex flex-wrap justify-between items-center gap-3">
          {/* Mascot Brand */}
          <Link
            to="/"
            className="flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-[var(--nb-butter)] focus-visible:outline-offset-4 rounded-lg"
          >
            <img
              src={whispMascot}
              alt=""
              width={34}
              height={34}
              className="w-8 h-8 sm:w-9 sm:h-9 object-contain transition-transform duration-150 group-hover:-rotate-6 group-hover:scale-105"
            />
            <span className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--nb-cream)]">
              WHISP
            </span>
          </Link>

          {/* Navigation & Search */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            {user && (
              <>
                {/* Search Bar */}
                <div
                  ref={searchBoxRef}
                  className="relative order-last sm:order-none w-full sm:w-auto"
                >
                  <form onSubmit={handleSearch} className="flex items-center">
                    <div className="relative w-full sm:w-52 md:w-64">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--nb-ink-soft)]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Find friends..."
                        aria-label="Search users"
                        className="pl-9 pr-3.5 py-1.5 w-full rounded-full bg-[var(--nb-cream)] text-[var(--nb-ink)] placeholder:text-[var(--nb-ink-soft)] border-2 border-[var(--nb-cream)] text-xs font-medium shadow-[2px_2px_0_var(--nb-butter)] focus:outline-none focus:ring-2 focus:ring-[var(--nb-mint)]"
                        disabled={isSearching}
                      />
                    </div>
                  </form>
                  {searchError && (
                    <div className="absolute top-full left-0 mt-2 px-3 py-2 bg-[var(--nb-coral)] text-[var(--nb-ink)] text-xs font-bold rounded-xl border-2 border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-ink)] z-50">
                      {searchError}
                    </div>
                  )}
                  {showDropdown && searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-card text-card-foreground border-[2.5px] border-[var(--nb-border-color)] rounded-2xl shadow-[6px_6px_0_var(--nb-sky)] overflow-hidden z-50">
                      {searchResults.map((match) => (
                        <button
                          key={match._id}
                          type="button"
                          onClick={() => selectResult(match._id)}
                          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-left text-xs hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] transition-colors"
                        >
                          <UserAvatar
                            username={match.username}
                            avatar={match.avatar}
                            size="xs"
                          />
                          <span className="font-mono-label font-bold truncate">
                            @{match.username}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Navigation Links */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Link
                    to="/timeline"
                    className={navPillClass(
                      location.pathname === "/timeline" ||
                        location.pathname === "/"
                    )}
                  >
                    Timeline
                  </Link>
                  <Link
                    to="/friends"
                    className={navPillClass(
                      location.pathname.startsWith("/friends")
                    )}
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Friends</span>
                    {pendingFriendRequests > 0 && (
                      <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[var(--nb-butter)] text-[var(--nb-ink)] border border-[var(--nb-ink)] text-[10px] font-bold leading-4">
                        {pendingFriendRequests > 99
                          ? "99+"
                          : pendingFriendRequests}
                      </span>
                    )}
                  </Link>
                  <Link
                    to="/messages"
                    className={navPillClass(
                      location.pathname.startsWith("/messages")
                    )}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Messages</span>
                    {totalUnreadMessages > 0 && (
                      <span
                        data-testid="unread-messages-badge"
                        className="ml-0.5 px-1.5 py-0.2 rounded-full bg-[var(--nb-coral)] text-[var(--nb-ink)] border border-[var(--nb-ink)] text-[10px] font-bold leading-4"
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
                      className="relative p-2 rounded-full border-2 border-transparent text-[var(--nb-cream)] hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-butter)] transition-colors cursor-pointer"
                    >
                      <Bell className="h-4 w-4" />
                      {unreadNotifications > 0 && (
                        <span
                          data-testid="unread-notifications-badge"
                          className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[var(--nb-coral)] text-[var(--nb-ink)] border border-[var(--nb-ink)] text-[9px] font-mono-label font-bold flex items-center justify-center"
                        >
                          {unreadNotifications > 9 ? "9+" : unreadNotifications}
                        </span>
                      )}
                    </button>

                    {showNotifications && (
                      <div className="absolute right-0 mt-2 w-80 max-w-[90vw] bg-card text-card-foreground border-[2.5px] border-[var(--nb-border-color)] rounded-2xl shadow-[8px_8px_0_var(--nb-sky)] overflow-hidden z-50">
                        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-[var(--nb-border-color)] bg-[var(--nb-butter)] text-[var(--nb-ink)]">
                          <span className="font-display text-sm font-extrabold">
                            Notifications
                          </span>
                          <div className="flex items-center gap-2 text-[11px] font-mono-label font-bold">
                            {unreadNotifications > 0 && (
                              <button
                                type="button"
                                onClick={markAllNotificationsRead}
                                className="underline hover:opacity-80 cursor-pointer"
                              >
                                Mark read
                              </button>
                            )}
                            {notifications.length > 0 && (
                              <button
                                type="button"
                                onClick={clearAllNotifications}
                                className="underline hover:opacity-80 cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y-2 divide-dashed divide-[var(--nb-border-color)]/25">
                          {notifications.length === 0 ? (
                            <p className="text-xs text-muted-foreground font-mono-label text-center py-6">
                              No notifications yet
                            </p>
                          ) : (
                            notifications.map((notif) => (
                              <button
                                key={notif._id}
                                type="button"
                                onClick={() => handleNotificationClick(notif)}
                                className={`w-full flex items-start gap-2.5 px-3.5 py-2.5 text-left hover:bg-muted transition-colors cursor-pointer ${
                                  !notif.read
                                    ? "bg-[var(--nb-mint)]/20 dark:bg-[var(--nb-mint)]/10"
                                    : ""
                                }`}
                              >
                                <UserAvatar
                                  username={notif.actor?.username}
                                  avatar={notif.actor?.avatar}
                                  size="xs"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs text-foreground leading-snug">
                                    <span className="font-mono-label font-bold">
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
                                  <p className="text-[10px] font-mono-label text-muted-foreground mt-0.5">
                                    {notif.createdAt
                                      ? formatDistanceToNow(
                                          new Date(notif.createdAt),
                                          { addSuffix: true }
                                        )
                                      : ""}
                                  </p>
                                </div>
                                {!notif.read && (
                                  <span className="w-2.5 h-2.5 rounded-full bg-[var(--nb-coral)] border border-[var(--nb-ink)] mt-1 shrink-0" />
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
                    className={navPillClass(
                      location.pathname === `/profile/${user._id}`
                    )}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span className="max-w-[90px] truncate">
                      {user.username}
                    </span>
                  </Link>
                  <Link
                    to="/settings"
                    aria-label="Settings"
                    className={`p-2 rounded-full border-2 transition-colors ${
                      location.pathname === "/settings"
                        ? "bg-[var(--nb-sky)] text-[var(--nb-ink)] border-[var(--nb-sky)] shadow-[2px_2px_0_var(--nb-coral)]"
                        : "text-[var(--nb-cream)] border-transparent hover:bg-[var(--nb-sky)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-sky)]"
                    }`}
                  >
                    <SettingsIcon className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Log out"
                    title="Log out"
                    className="p-2 rounded-full border-2 border-transparent text-[var(--nb-cream)] hover:bg-[var(--nb-coral)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-coral)] transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              </>
            )}
            {!user && (
              <div className="flex items-center gap-2.5">
                <Link
                  to="/login"
                  className="px-4 py-1.5 text-xs font-display font-extrabold rounded-xl bg-[var(--nb-cream)] text-[var(--nb-ink)] border-2 border-[var(--nb-cream)] shadow-[2px_2px_0_var(--nb-butter)] hover:-translate-x-px hover:-translate-y-px transition-transform"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-1.5 text-xs font-display font-extrabold rounded-xl bg-[var(--nb-mint)] text-[var(--nb-ink)] border-2 border-[var(--nb-butter)] shadow-[2px_2px_0_var(--nb-coral)] hover:-translate-x-px hover:-translate-y-px transition-transform"
                >
                  Join circle
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
