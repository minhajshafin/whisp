import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import * as authAPI from "@/api/authAPI";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail, Eye, EyeOff, ArrowRight } from "lucide-react";

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleResendVerification = async () => {
    setResendLoading(true);
    setResendSuccess(false);
    try {
      await authAPI.resendVerification(formData.email);
      setResendSuccess(true);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to resend verification email"
      );
    } finally {
      setResendLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNeedsVerification(false);
    setResendSuccess(false);
    setLoading(true);
    try {
      const res = await authAPI.login(formData);
      const { _id, username, email, bio, avatar, token } = res.data || {};
      const userPayload =
        _id && username ? { _id, username, email, bio, avatar } : null;
      login(userPayload, token);
      navigate("/timeline");
    } catch (err) {
      const errorData = err.response?.data;
      if (errorData?.requiresVerification) setNeedsVerification(true);
      setError(errorData?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left branding panel (desktop only) */}
      <div className="hidden lg:flex lg:w-1/2 xl:w-3/5 flex-col items-center justify-center relative overflow-hidden bg-zinc-950 border-r border-dashed border-zinc-800 p-16">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "radial-gradient(circle, rgba(255,255,255,0.15) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,92,246,0.08),transparent_65%)]" />

        <div className="relative z-10 max-w-md text-center space-y-6">
          <div className="text-6xl mb-2 animate-slide-up">🕊️</div>
          <h1 className="text-5xl font-bold text-white tracking-tight animate-slide-up stagger-1">
            Whisp
          </h1>
          <p className="text-zinc-400 text-lg leading-relaxed animate-slide-up stagger-2">
            A tiny, cozy microblog where short thoughts, memes, and hot takes
            float by — just for your circle of friends.
          </p>
          <div className="neo-dot-divider opacity-30" />
          <div className="flex justify-center gap-8 text-zinc-500 text-sm animate-slide-up stagger-3">
            <span>280 chars</span>
            <span>·</span>
            <span>Friends only</span>
            <span>·</span>
            <span>No algorithm</span>
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8 bg-zinc-950 lg:bg-black">
        <div className="w-full max-w-sm space-y-8 animate-scale-in">
          <div className="lg:hidden text-center">
            <div className="text-4xl mb-2">🕊️</div>
            <h1 className="text-3xl font-bold text-white">Whisp</h1>
          </div>

          <div>
            <h2 className="text-2xl font-semibold text-white mb-1">
              Welcome back
            </h2>
            <p className="text-zinc-500 text-sm">
              Sign in to your account to continue
            </p>
          </div>

          {error && !needsVerification && (
            <Alert variant="destructive" className="text-xs py-2 animate-scale-in">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          {needsVerification && (
            <div className="rounded-lg border border-dashed border-violet-500/40 bg-violet-950/20 p-3 space-y-2 animate-scale-in">
              <div className="flex items-center gap-2 text-violet-300 text-xs font-medium">
                <Mail className="h-3.5 w-3.5" />
                Email not verified
              </div>
              <p className="text-zinc-400 text-xs">{error}</p>
              {resendSuccess ? (
                <p className="text-emerald-400 text-xs font-medium">
                  ✓ Verification email sent
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resendLoading}
                  className="text-violet-400 hover:text-violet-300 text-xs underline transition-colors disabled:opacity-50"
                >
                  {resendLoading ? "Sending..." : "Resend verification email →"}
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium text-zinc-400">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                required
                className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-xs font-medium text-zinc-400"
                >
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs text-zinc-400 hover:text-white transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className="w-full h-10 px-3 pr-10 rounded-lg bg-zinc-900 border border-zinc-800 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-white text-black text-sm font-semibold hover:bg-zinc-100 transition-colors disabled:opacity-50 rounded-lg gap-2"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
                  Signing in…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </Button>
          </form>

          <p className="text-center text-sm text-zinc-500">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="text-white font-medium hover:underline transition-colors"
            >
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
