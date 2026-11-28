import { Link, useNavigate, useLocation } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/hooks/useAuth";
import * as authAPI from "@/api/authAPI";
import * as userAPI from "@/api/userAPI";
import UserAvatar from "@/components/UserAvatar";
import {
  Search,
  User,
  LogOut,
  Settings as SettingsIcon,
  Users,
  MessageSquare,
} from "lucide-react";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowDropdown(false);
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

  return (
    <nav className="sticky top-0 z-50 px-3 sm:px-4 pt-3 sm:pt-4">
      <div className="neo-glass-navbar max-w-6xl mx-auto px-4 sm:px-6 py-2.5 sm:py-3">
        <div className="flex flex-wrap justify-between items-center gap-3">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <span className="text-xl sm:text-2xl font-semibold text-neo-primary transition-all">
              Whisp
            </span>
            <span className="text-lg sm:text-xl opacity-60 group-hover:opacity-100 transition-opacity">
              🕊️
            </span>
          </Link>

          {/* Navigation & Search */}
          <div className="flex items-center gap-2 sm:gap-4 flex-wrap">
            {user && (
              <>
                {/* Search Bar */}
                <div ref={searchBoxRef} className="relative order-last sm:order-none w-full sm:w-auto">
                  <form onSubmit={handleSearch} className="flex items-center">
                    <div className="relative w-full sm:w-56 md:w-64">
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
                  </Link>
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
