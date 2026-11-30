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
  Home,
  ChevronDown,
  X,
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

const iconBtnClass = (isActive, hoverAccent = "butter") => {
  const accentMap = {
    butter:
      "hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-butter)]",
    sky: "hover:bg-[var(--nb-sky)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-sky)]",
    coral:
      "hover:bg-[var(--nb-coral)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-coral)]",
  };
  const activeBg =
    hoverAccent === "sky"
      ? "bg-[var(--nb-sky)] text-[var(--nb-ink)] border-[var(--nb-sky)] shadow-[2px_2px_0_var(--nb-coral)]"
      : "bg-[var(--nb-butter)] text-[var(--nb-ink)] border-[var(--nb-butter)] shadow-[2px_2px_0_var(--nb-coral)]";

  return `relative inline-flex items-center justify-center min-h-[42px] min-w-[42px] md:min-h-9 md:min-w-9 p-2 rounded-full border-2 transition-colors cursor-pointer ${
    isActive
      ? activeBg
      : `text-[var(--nb-cream)] border-transparent ${accentMap[hoverAccent]}`
  }`;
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
  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  const searchBoxRef = useRef(null);
  const searchInputRef = useRef(null);
  const notifBoxRef = useRef(null);
  const accountMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (notifBoxRef.current && !notifBoxRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(e.target)
      ) {
        setShowAccountMenu(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowDropdown(false);
        setShowNotifications(false);
        setShowAccountMenu(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }
  }, [mobileSearchOpen]);

  const handleLogout = async () => {
    setShowAccountMenu(false);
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
        setMobileSearchOpen(false);
      } else if (matches.length > 1) {
        setSearchResults(matches);
        setShowDropdown(true);
      } else if (/^[a-f\d]{24}$/i.test(query)) {
        navigate(`/profile/${query}`);
        setSearchQuery("");
        setMobileSearchOpen(false);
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
    setMobileSearchOpen(false);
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

  const isTimelineActive =
    location.pathname === "/timeline" || location.pathname === "/";
  const isFriendsActive = location.pathname.startsWith("/friends");
  const isMessagesActive = location.pathname.startsWith("/messages");
  const isProfileActive =
    Boolean(user?._id) && location.pathname === `/profile/${user._id}`;
  const isSettingsActive = location.pathname === "/settings";

  const navPillClass = (isActive) =>
    `min-h-[40px] md:min-h-0 px-2 md:px-2.5 lg:px-3 py-1.5 text-[11px] md:text-xs font-mono-label font-bold rounded-full border-2 transition-[translate,box-shadow,background-color,color,border-color] duration-150 inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
      isActive
        ? "bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-mint)] shadow-[2px_2px_0_var(--nb-coral)]"
        : "bg-[var(--nb-ink-surface,oklch(0.23_0.035_282))] md:bg-transparent text-[var(--nb-cream)] border-[var(--nb-cream)]/15 md:border-transparent hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] hover:border-[var(--nb-butter)] hover:-translate-y-px"
    }`;

  return (
    <header className="sticky top-0 z-50 bg-[var(--nb-ink)] text-[var(--nb-cream)] border-b-[3px] border-[var(--nb-ink)] dark:border-[var(--nb-butter)] pt-[env(safe-area-inset-top,0px)]">
      <nav
        aria-label="Primary"
        className="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5"
      >
        <div className="flex flex-wrap md:flex-nowrap items-center justify-between gap-x-2 gap-y-2 lg:gap-3">
          {/* Mascot Brand */}
          <Link
            to="/"
            className="flex items-center gap-2 sm:gap-2.5 shrink-0 group focus-visible:outline-2 focus-visible:outline-[var(--nb-butter)] focus-visible:outline-offset-4 rounded-lg"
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

          {/* Right Utility & Account Cluster */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 md:order-last">
            {user ? (
              <>
                {/* Mobile Search Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    setMobileSearchOpen((prev) => !prev);
                    setShowNotifications(false);
                    setShowAccountMenu(false);
                  }}
                  aria-label={mobileSearchOpen ? "Close search" : "Find friends"}
                  aria-expanded={mobileSearchOpen}
                  aria-controls="navbar-search-panel"
                  className={`md:hidden ${iconBtnClass(mobileSearchOpen, "butter")}`}
                >
                  {mobileSearchOpen ? (
                    <X className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Search className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                {/* Notifications Bell (single instance across mobile + desktop) */}
                <div ref={notifBoxRef} className="sm:relative">
                  <button
                    type="button"
                    aria-label="Notifications"
                    aria-expanded={showNotifications}
                    onClick={() => {
                      setShowNotifications((prev) => !prev);
                      setShowAccountMenu(false);
                    }}
                    className={iconBtnClass(showNotifications, "butter")}
                  >
                    <Bell className="h-4 w-4" aria-hidden="true" />
                    {unreadNotifications > 0 && (
                      <span
                        data-testid="unread-notifications-badge"
                        className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--nb-coral)] text-[var(--nb-ink)] border border-[var(--nb-ink)] text-[9px] font-mono-label font-bold flex items-center justify-center"
                      >
                        {unreadNotifications > 9 ? "9+" : unreadNotifications}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute inset-x-3 sm:inset-x-auto sm:right-0 top-full mt-2 sm:w-80 bg-card text-card-foreground border-[2.5px] border-[var(--nb-border-color)] rounded-2xl shadow-[8px_8px_0_var(--nb-sky)] overflow-hidden z-50">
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

                {/* Desktop Profile, Settings & Logout */}
                <div className="hidden md:flex items-center gap-1">
                  <Link
                    to={`/profile/${user._id}`}
                    aria-label={`Profile: ${user.username}`}
                    aria-current={isProfileActive ? "page" : undefined}
                    className={navPillClass(isProfileActive)}
                  >
                    <User className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden lg:inline max-w-[90px] truncate">
                      {user.username}
                    </span>
                  </Link>
                  <Link
                    to="/settings"
                    aria-label="Settings"
                    aria-current={isSettingsActive ? "page" : undefined}
                    className={iconBtnClass(isSettingsActive, "sky")}
                  >
                    <SettingsIcon className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Log out"
                    title="Log out"
                    className={iconBtnClass(false, "coral")}
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Mobile Account Menu (keeps Profile, Settings & Log out neat) */}
                <div ref={accountMenuRef} className="md:hidden sm:relative">
                  <button
                    type="button"
                    aria-label="Account menu"
                    aria-expanded={showAccountMenu}
                    aria-controls="mobile-account-menu"
                    onClick={() => {
                      setShowAccountMenu((prev) => !prev);
                      setShowNotifications(false);
                    }}
                    className={`inline-flex items-center gap-1 min-h-[42px] pl-1 pr-2 py-1 rounded-full border-2 transition-colors cursor-pointer ${
                      showAccountMenu || isProfileActive || isSettingsActive
                        ? "bg-[var(--nb-sky)] text-[var(--nb-ink)] border-[var(--nb-sky)] shadow-[2px_2px_0_var(--nb-coral)]"
                        : "bg-[var(--nb-ink-surface,oklch(0.23_0.035_282))] text-[var(--nb-cream)] border-[var(--nb-cream)]/25 hover:border-[var(--nb-butter)]"
                    }`}
                  >
                    <UserAvatar
                      username={user.username}
                      avatar={user.avatar}
                      size="xs"
                    />
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform duration-150 ${
                        showAccountMenu ? "rotate-180" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {showAccountMenu && (
                    <div
                      id="mobile-account-menu"
                      className="absolute right-3 sm:right-0 top-full mt-2 w-60 max-w-[calc(100dvw-1.5rem)] bg-card text-card-foreground border-[2.5px] border-[var(--nb-border-color)] rounded-2xl shadow-[8px_8px_0_var(--nb-coral)] overflow-hidden z-50"
                    >
                      <div className="flex items-center gap-2.5 px-3.5 py-3 border-b-2 border-[var(--nb-border-color)] bg-[var(--nb-butter)] text-[var(--nb-ink)]">
                        <UserAvatar
                          username={user.username}
                          avatar={user.avatar}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <p className="font-mono-label text-xs font-bold truncate">
                            @{user.username}
                          </p>
                          <p className="text-[11px] opacity-80">Signed in</p>
                        </div>
                      </div>

                      <div className="p-1.5 space-y-1 font-mono-label text-xs font-bold">
                        <Link
                          to={`/profile/${user._id}`}
                          aria-current={isProfileActive ? "page" : undefined}
                          onClick={() => setShowAccountMenu(false)}
                          className={`min-h-[44px] px-3 rounded-xl flex items-center gap-2.5 transition-colors ${
                            isProfileActive
                              ? "bg-[var(--nb-mint)] text-[var(--nb-ink)] border-2 border-[var(--nb-ink)]"
                              : "hover:bg-muted text-foreground"
                          }`}
                        >
                          <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>My Profile</span>
                        </Link>
                        <Link
                          to="/settings"
                          aria-current={isSettingsActive ? "page" : undefined}
                          onClick={() => setShowAccountMenu(false)}
                          className={`min-h-[44px] px-3 rounded-xl flex items-center gap-2.5 transition-colors ${
                            isSettingsActive
                              ? "bg-[var(--nb-sky)] text-[var(--nb-ink)] border-2 border-[var(--nb-ink)]"
                              : "hover:bg-muted text-foreground"
                          }`}
                        >
                          <SettingsIcon
                            className="h-4 w-4 shrink-0"
                            aria-hidden="true"
                          />
                          <span>Settings</span>
                        </Link>
                        <div className="nb-divider my-1" />
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full min-h-[44px] px-3 rounded-xl flex items-center gap-2.5 text-left text-[var(--nb-ink)] bg-[var(--nb-coral)] border-2 border-[var(--nb-ink)] hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Log out</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/login"
                  className="px-3.5 sm:px-4 py-1.5 text-xs font-display font-extrabold rounded-xl bg-[var(--nb-cream)] text-[var(--nb-ink)] border-2 border-[var(--nb-cream)] shadow-[2px_2px_0_var(--nb-butter)] hover:-translate-x-px hover:-translate-y-px transition-transform whitespace-nowrap"
                >
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="px-3.5 sm:px-4 py-1.5 text-xs font-display font-extrabold rounded-xl bg-[var(--nb-mint)] text-[var(--nb-ink)] border-2 border-[var(--nb-butter)] shadow-[2px_2px_0_var(--nb-coral)] hover:-translate-x-px hover:-translate-y-px transition-transform whitespace-nowrap"
                >
                  Join circle
                </Link>
              </div>
            )}
          </div>

          {user && (
            <>
              {/* Expandable Search on Mobile / Inline Search on Desktop */}
              <div
                id="navbar-search-panel"
                ref={searchBoxRef}
                className={`relative w-full md:w-40 lg:w-56 xl:w-64 ${
                  mobileSearchOpen ? "block order-2" : "hidden"
                } md:block md:order-none md:ml-auto`}
              >
                <form onSubmit={handleSearch} className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search
                      className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[var(--nb-ink-soft)]"
                      aria-hidden="true"
                    />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Find friends..."
                      aria-label="Search users"
                      className="min-h-[40px] md:min-h-0 pl-9 pr-3.5 py-1.5 w-full rounded-full bg-[var(--nb-cream)] text-[var(--nb-ink)] placeholder:text-[var(--nb-ink-soft)] border-2 border-[var(--nb-cream)] text-sm md:text-xs font-medium shadow-[2px_2px_0_var(--nb-butter)] focus:outline-none focus:ring-2 focus:ring-[var(--nb-mint)]"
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
                        className="w-full min-h-[44px] flex items-center gap-2.5 px-3 py-2.5 text-left text-xs hover:bg-[var(--nb-butter)] hover:text-[var(--nb-ink)] transition-colors cursor-pointer"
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

              {/* Primary Navigation — single semantic list across mobile & desktop */}
              <div className="w-full order-3 grid grid-cols-3 gap-1.5 pt-2 border-t border-[var(--nb-cream)]/15 md:w-auto md:order-none md:flex md:items-center md:gap-1.5 md:pt-0 md:border-t-0">
                <Link
                  to="/timeline"
                  aria-current={isTimelineActive ? "page" : undefined}
                  className={navPillClass(isTimelineActive)}
                >
                  <Home
                    className="h-3.5 w-3.5 md:hidden shrink-0"
                    aria-hidden="true"
                  />
                  <span>Timeline</span>
                </Link>
                <Link
                  to="/friends"
                  aria-current={isFriendsActive ? "page" : undefined}
                  className={navPillClass(isFriendsActive)}
                >
                  <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Friends</span>
                  {pendingFriendRequests > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[var(--nb-butter)] text-[var(--nb-ink)] border border-[var(--nb-ink)] text-[10px] font-bold leading-4">
                      {pendingFriendRequests > 99
                        ? "99+"
                        : pendingFriendRequests}
                    </span>
                  )}
                </Link>
                <Link
                  to="/messages"
                  aria-current={isMessagesActive ? "page" : undefined}
                  className={navPillClass(isMessagesActive)}
                >
                  <MessageSquare
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="md:hidden">Chats</span>
                  <span className="hidden md:inline">Messages</span>
                  {totalUnreadMessages > 0 && (
                    <span
                      data-testid="unread-messages-badge"
                      className="px-1.5 py-0.2 rounded-full bg-[var(--nb-coral)] text-[var(--nb-ink)] border border-[var(--nb-ink)] text-[10px] font-bold leading-4"
                    >
                      {totalUnreadMessages > 99 ? "99+" : totalUnreadMessages}
                    </span>
                  )}
                </Link>
              </div>
            </>
          )}
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
