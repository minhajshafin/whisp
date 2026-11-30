import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import * as authAPI from "@/api/authAPI";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import whispMascot from "@/assets/whisp-mascot.png";
import { Mail, Eye, EyeOff, ArrowRight, ArrowLeft } from "lucide-react";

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
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left colorful Neo-Brutalist branding panel (desktop) */}
      <div
        className="hidden lg:flex lg:w-1/2 xl:w-[54%] flex-col justify-between relative overflow-hidden bg-[var(--nb-lavender)] text-[var(--nb-ink)] border-r-[3px] border-[var(--nb-ink)] p-12 xl:p-16"
        style={{
          backgroundImage:
            "radial-gradient(circle, oklch(0.16 0.03 282 / 0.12) 1.4px, transparent 1.4px)",
          backgroundSize: "24px 24px",
        }}
      >
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--nb-ink)] text-[var(--nb-cream)] border-2 border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-butter)] font-mono-label text-xs font-bold hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Whisp</span>
          </Link>
        </div>

        <div className="max-w-lg space-y-6 my-auto">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[var(--nb-ink)] border-[3px] border-[var(--nb-ink)] shadow-[7px_7px_0_var(--nb-coral)] -rotate-3 p-3">
            <img
              src={whispMascot}
              alt="Whisp mascot"
              className="w-full h-full object-contain"
            />
          </div>

          <h1 className="font-display font-extrabold text-5xl xl:text-6xl leading-[0.95] tracking-tight">
            TINY THOUGHTS.
            <span className="flex flex-wrap gap-3 mt-3">
              <span className="inline-block px-4 py-1 rounded-2xl bg-[var(--nb-mint)] border-[3px] border-[var(--nb-ink)] shadow-[6px_6px_0_var(--nb-ink)] -rotate-2">
                WELCOME
              </span>
              <span className="inline-block px-4 py-1 rounded-2xl bg-[var(--nb-butter)] border-[3px] border-[var(--nb-ink)] shadow-[6px_6px_0_var(--nb-coral)] rotate-1">
                BACK.
              </span>
            </span>
          </h1>

          <p className="text-lg font-medium leading-relaxed max-w-md">
            Your cozy, text-only circle missed your hot takes. Sign back in to
            catch up with real friends.
          </p>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <span className="nb-pill px-3.5 py-1.5 text-xs bg-[var(--nb-mint)] shadow-[2px_2px_0_var(--nb-ink)]">
              FRIENDS ONLY
            </span>
            <span className="nb-pill px-3.5 py-1.5 text-xs bg-[var(--nb-coral)] shadow-[2px_2px_0_var(--nb-ink)]">
              NO ALGORITHM
            </span>
            <span className="nb-pill px-3.5 py-1.5 text-xs bg-[var(--nb-butter)] shadow-[2px_2px_0_var(--nb-ink)]">
              TEXT FIRST
            </span>
          </div>
        </div>

        <p className="font-mono-label text-xs font-bold opacity-80">
          WHISP · QUIET SPACE FOR YOUR REAL CIRCLE
        </p>
      </div>

      {/* Right theme-aware form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 nb-canvas-dots">
        <div className="w-full max-w-md space-y-6 animate-scale-in">
          <div className="lg:hidden flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display font-extrabold text-xl"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--nb-ink)] border-2 border-[var(--nb-border-color)] p-1.5 shadow-[3px_3px_0_var(--nb-coral)]">
                <img
                  src={whispMascot}
                  alt=""
                  className="w-full h-full object-contain"
                />
              </span>
              <span>WHISP</span>
            </Link>
            <Link
              to="/"
              className="font-mono-label text-xs font-bold underline underline-offset-4"
            >
              ← Home
            </Link>
          </div>

          <div className="nb-card-coral p-6 sm:p-8 space-y-6">
            <div>
              <span className="nb-pill px-3 py-1 text-[11px] bg-[var(--nb-sky)] mb-3">
                SIGN IN
              </span>
              <h2 className="font-display text-3xl font-extrabold tracking-tight">
                Welcome back
              </h2>
              <p className="text-muted-foreground text-sm mt-1">
                Sign in to your account to continue
              </p>
            </div>

            {error && !needsVerification && (
              <Alert variant="destructive" className="text-xs py-2.5 animate-scale-in">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {needsVerification && (
              <div className="rounded-xl border-2 border-[var(--nb-border-color)] bg-[var(--nb-butter)] text-[var(--nb-ink)] p-3.5 space-y-2 shadow-[4px_4px_0_var(--nb-ink)] animate-scale-in">
                <div className="flex items-center gap-2 text-xs font-mono-label font-bold">
                  <Mail className="h-4 w-4" />
                  Email not verified
                </div>
                <p className="text-xs">{error}</p>
                {resendSuccess ? (
                  <p className="text-xs font-bold bg-[var(--nb-mint)] inline-block px-2 py-1 rounded border border-[var(--nb-ink)]">
                    ✓ Verification email sent
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={handleResendVerification}
                    disabled={resendLoading}
                    className="text-xs font-mono-label font-bold underline underline-offset-4 hover:opacity-80 disabled:opacity-50 cursor-pointer"
                  >
                    {resendLoading
                      ? "Sending..."
                      : "Resend verification email →"}
                  </button>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="font-mono-label text-xs font-bold uppercase">
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="password"
                    className="font-mono-label text-xs font-bold uppercase"
                  >
                    Password
                  </Label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-mono-label font-bold text-muted-foreground hover:text-foreground underline underline-offset-4"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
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
                variant="destructive"
                size="lg"
                disabled={loading}
                className="w-full mt-2"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 border-2 border-[var(--nb-ink)]/30 border-t-[var(--nb-ink)] rounded-full animate-spin" />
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

            <div className="nb-divider" />

            <p className="text-center text-sm text-muted-foreground">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="font-display font-extrabold text-foreground underline decoration-2 underline-offset-4 hover:text-[var(--nb-coral)]"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
