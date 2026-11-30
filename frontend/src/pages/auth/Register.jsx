import { useState } from "react";
import { Link } from "react-router-dom";
import * as authAPI from "@/api/authAPI";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import whispMascot from "@/assets/whisp-mascot.png";
import {
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

const Register = () => {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [success, setSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authAPI.register(formData);
      setRegisteredEmail(formData.email);
      setSuccess(true);
      setFormData({ username: "", email: "", password: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const passwordStrength = (pw) => {
    if (!pw) return null;
    if (pw.length < 6)
      return {
        label: "Too short",
        color: "bg-[var(--nb-coral)]",
        width: "25%",
      };
    if (pw.length < 10)
      return {
        label: "Weak",
        color: "bg-[var(--nb-peach)]",
        width: "50%",
      };
    if (pw.length < 14 || !/[^a-zA-Z0-9]/.test(pw))
      return {
        label: "Good",
        color: "bg-[var(--nb-butter)]",
        width: "75%",
      };
    return {
      label: "Strong",
      color: "bg-[var(--nb-mint)]",
      width: "100%",
    };
  };

  const strength = passwordStrength(formData.password);

  const LeftBrandingPanel = () => (
    <div
      className="hidden lg:flex lg:w-1/2 xl:w-[54%] flex-col justify-between relative overflow-hidden bg-[var(--nb-sky)] text-[var(--nb-ink)] border-r-[3px] border-[var(--nb-ink)] p-12 xl:p-16"
      style={{
        backgroundImage:
          "radial-gradient(circle, oklch(0.16 0.03 282 / 0.14) 1.5px, transparent 1.5px)",
        backgroundSize: "22px 22px",
      }}
    >
      <div className="flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--nb-ink)] text-[var(--nb-cream)] border-2 border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-mint)] font-mono-label text-xs font-bold hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Whisp</span>
        </Link>
      </div>

      <div className="max-w-lg space-y-6 my-auto">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-[var(--nb-ink)] border-[3px] border-[var(--nb-ink)] shadow-[7px_7px_0_var(--nb-butter)] rotate-3 p-3">
          <img
            src={whispMascot}
            alt="Whisp mascot"
            className="w-full h-full object-contain"
          />
        </div>

        <h1 className="font-display font-extrabold text-5xl xl:text-6xl leading-[0.95] tracking-tight">
          NO NOISE.
          <span className="flex flex-wrap gap-3 mt-3">
            <span className="inline-block px-4 py-1 rounded-2xl bg-[var(--nb-butter)] border-[3px] border-[var(--nb-ink)] shadow-[6px_6px_0_var(--nb-ink)] -rotate-2">
              JOIN THE
            </span>
            <span className="inline-block px-4 py-1 rounded-2xl bg-[var(--nb-mint)] border-[3px] border-[var(--nb-ink)] shadow-[6px_6px_0_var(--nb-coral)] rotate-1">
              CIRCLE.
            </span>
          </span>
        </h1>

        <p className="text-lg font-medium leading-relaxed max-w-md">
          A cozy, text-only hangout where short thoughts, hot takes, and 1:1
          chats stay strictly among friends.
        </p>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <span className="nb-pill px-3.5 py-1.5 text-xs bg-[var(--nb-butter)] shadow-[2px_2px_0_var(--nb-ink)]">
            280 CHARS
          </span>
          <span className="nb-pill px-3.5 py-1.5 text-xs bg-[var(--nb-mint)] shadow-[2px_2px_0_var(--nb-ink)]">
            REAL FRIENDS
          </span>
          <span className="nb-pill px-3.5 py-1.5 text-xs bg-[var(--nb-lavender)] shadow-[2px_2px_0_var(--nb-ink)]">
            ZERO ADS
          </span>
        </div>
      </div>

      <p className="font-mono-label text-xs font-bold opacity-80">
        WHISP · FREE FOREVER FOR YOUR CIRCLE
      </p>
    </div>
  );

  if (success) {
    return (
      <div className="min-h-screen flex flex-col lg:flex-row">
        <LeftBrandingPanel />

        <div className="flex-1 flex items-center justify-center p-6 sm:p-10 nb-canvas-dots">
          <div className="w-full max-w-md nb-card-sky p-6 sm:p-8 text-center space-y-6 animate-scale-in">
            <div className="mx-auto w-16 h-16 rounded-2xl bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[2.5px] border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-ink)] flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-extrabold mb-2">
                Check your email
              </h2>
              <p className="text-muted-foreground text-sm">
                We sent a verification link to
              </p>
              <p className="font-mono-label font-bold mt-1.5 inline-block px-3 py-1 rounded-full bg-[var(--nb-butter)] text-[var(--nb-ink)] border-2 border-[var(--nb-ink)] text-xs">
                {registeredEmail}
              </p>
            </div>
            <div className="rounded-xl border-2 border-dashed border-[var(--nb-border-color)] bg-muted/60 p-4 text-left space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Mail className="h-4 w-4 shrink-0" />
                <span>Click the link in your email to activate your account</span>
              </div>
              <p className="text-muted-foreground text-xs pl-6">
                Link expires in 24 hours
              </p>
            </div>
            <div className="space-y-2.5">
              <Button asChild size="lg" className="w-full">
                <Link to="/login">
                  Go to Login <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <button
                type="button"
                onClick={() => setSuccess(false)}
                className="w-full text-xs font-mono-label font-bold text-muted-foreground hover:text-foreground underline underline-offset-4 py-2 cursor-pointer"
              >
                Register another account
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <LeftBrandingPanel />

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 nb-canvas-dots">
        <div className="w-full max-w-md space-y-6 animate-scale-in">
          <div className="lg:hidden flex items-center justify-between">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-display font-extrabold text-xl"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-[var(--nb-ink)] border-2 border-[var(--nb-border-color)] p-1.5 shadow-[3px_3px_0_var(--nb-sky)]">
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

          <div className="nb-card-sky p-6 sm:p-8 space-y-6">
            <div>
              <span className="nb-pill px-3 py-1 text-[11px] bg-[var(--nb-butter)] mb-3">
                JOIN CIRCLE
              </span>
              <h2 className="font-display text-3xl font-extrabold tracking-tight">
                Create an account
              </h2>
              <p className="text-muted-foreground text-sm mt-1">
                Join Whisp and share with friends
              </p>
            </div>

            {error && (
              <Alert variant="destructive" className="text-xs py-2.5 animate-scale-in">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label
                  htmlFor="username"
                  className="font-mono-label text-xs font-bold uppercase"
                >
                  Username
                </Label>
                <Input
                  id="username"
                  name="username"
                  type="text"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="johndoe"
                  required
                  minLength={3}
                  maxLength={32}
                />
              </div>

              <div className="space-y-1.5">
                <Label
                  htmlFor="email"
                  className="font-mono-label text-xs font-bold uppercase"
                >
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
                <Label
                  htmlFor="password"
                  className="font-mono-label text-xs font-bold uppercase"
                >
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="••••••••"
                    required
                    minLength={6}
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
                {strength && (
                  <div className="space-y-1 pt-1">
                    <div className="h-2 w-full rounded-full bg-muted border-2 border-[var(--nb-border-color)] overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${strength.color}`}
                        style={{ width: strength.width }}
                      />
                    </div>
                    <p className="text-xs font-mono-label font-bold text-muted-foreground">
                      Strength: {strength.label}
                    </p>
                  </div>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={loading}
                className="w-full mt-2"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 border-2 border-[var(--nb-ink)]/30 border-t-[var(--nb-ink)] rounded-full animate-spin" />
                    Creating account…
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    Create Account
                    <ArrowRight className="h-4 w-4" />
                  </span>
                )}
              </Button>
            </form>

            <div className="nb-divider" />

            <p className="text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-display font-extrabold text-foreground underline decoration-2 underline-offset-4 hover:text-[var(--nb-coral)]"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
