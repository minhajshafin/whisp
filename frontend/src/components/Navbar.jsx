import { Link, useNavigate, useLocation } from "react-router-dom";
import { useContext, useState } from "react";
import { AuthContext } from "@/context/AuthContext";
import axiosInstance from "@/api/axiosInstance";
import {
  Search,
  User,
  LogOut,
  Settings as SettingsIcon,
  Users,
  MessageSquare,
} from "lucide-react";

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchId, setSearchId] = useState("");
  const [searchError, setSearchError] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = (searchId || "").trim();
    if (!query) return;

    setSearchError("");
    setIsSearching(true);

    try {
      // Try to search by username first
      const res = await axiosInstance.get(
        `/users/search/${encodeURIComponent(query)}`
      );
      navigate(`/profile/${res.data._id}`);
      setSearchId("");
    } catch (err) {
      // If search fails, check if it's a valid MongoDB ObjectID (24 hex chars)
      if (/^[a-f\d]{24}$/i.test(query)) {
        // Looks like an ID, try navigating directly
        navigate(`/profile/${query}`);
        setSearchId("");
      } else {
        setSearchError(err.response?.data?.message || "User not found");
        setTimeout(() => setSearchError(""), 3000);
      }
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <nav className="sticky top-0 z-50 px-4 pt-4">
      <div className="neo-glass-navbar max-w-6xl mx-auto px-6 py-3">
        <div className="flex justify-between items-center">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <span className="text-2xl font-semibold text-neo-primary transition-all">
              Whisp
            </span>
            <span className="text-xl opacity-60 group-hover:opacity-100 transition-opacity">
              🕊️
            </span>
          </Link>

          {/* Search & Navigation */}
          <div className="flex items-center gap-4">
            {user && (
              <>
                {/* Search Bar */}
                <div className="relative hidden md:block">
                  <form onSubmit={handleSearch} className="flex items-center">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neo-muted" />
                      <input
                        type="text"
                        value={searchId}
                        onChange={(e) => setSearchId(e.target.value)}
                        placeholder="Search users..."
                        className="pl-9 pr-3 py-1.5 w-64 neo-input text-neo-primary placeholder:text-neo-muted"
                        disabled={isSearching}
                      />
                    </div>
                  </form>
                  {searchError && (
                    <div className="absolute top-full left-0 mt-2 px-3 py-2 bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs rounded-lg neo-border animate-scale-in">
                      {searchError}
                    </div>
                  )}
                </div>

                {/* Navigation Links */}
                <div className="flex items-center gap-1">
                  <Link
                    to="/timeline"
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all text-neo-secondary relative ${
                      location.pathname === "/timeline"
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    Timeline
                  </Link>
                  <Link
                    to="/friends"
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 text-neo-secondary relative ${
                      location.pathname === "/friends"
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <Users className="h-3.5 w-3.5" />
                    Friends
                  </Link>
                  <Link
                    to="/messages"
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 text-neo-secondary relative ${
                      location.pathname.startsWith("/messages")
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Messages
                  </Link>
                  <Link
                    to={`/profile/${user._id}`}
                    className={`px-3 py-1.5 text-xs font-medium rounded-full transition-all flex items-center gap-1.5 text-neo-secondary relative ${
                      location.pathname === `/profile/${user._id}`
                        ? "text-zinc-900 dark:text-zinc-100 nav-active"
                        : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <User className="h-3.5 w-3.5" />
                    {user.username}
                  </Link>
                  <Link
                    to="/settings"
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
