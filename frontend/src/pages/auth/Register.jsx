import { useState } from "react";
import { Link } from "react-router-dom";
import * as authAPI from "@/api/authAPI";
import { Button } from "@/components/ui/button";
import { Mail, Eye, EyeOff, ArrowRight, CheckCircle2 } from "lucide-react";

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
      return { label: "Too short", color: "bg-red-500", width: "25%" };
    if (pw.length < 10)
      return { label: "Weak", color: "bg-orange-400", width: "50%" };
    if (pw.length < 14 || !/[^a-zA-Z0-9]/.test(pw))
      return { label: "Good", color: "bg-yellow-400", width: "75%" };
    return { label: "Strong", color: "bg-emerald-400", width: "100%" };
  };

  const strength = passwordStrength(formData.password);

  if (success) {
    return (
      <div className="min-h-screen flex">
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
            <div className="text-6xl animate-slide-up">🕊️</div>
            <h1 className="text-5xl font-bold text-white tracking-tight animate-slide-up stagger-1">
              Whisp
            </h1>
            <p className="text-zinc-400 text-lg leading-relaxed animate-slide-up stagger-2">
              A tiny, cozy microblog where short thoughts float by — just for
              your circle of friends.
            </p>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center p-8 bg-zinc-950 lg:bg-black">
          <div className="w-full max-w-sm text-center space-y-6 animate-scale-in">
            <div className="mx-auto w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-white mb-2">
                Check your email
              </h2>
              <p className="text-zinc-500 text-sm">
                We sent a verification link to
              </p>
              <p className="text-white font-medium mt-1">{registeredEmail}</p>
            </div>
            <div className="rounded-lg border border-dashed border-zinc-800 bg-zinc-900/50 p-4 text-left space-y-2">
              <div className="flex items-center gap-2 text-zinc-400 text-xs">
                <Mail className="h-3.5 w-3.5" />
                <span>Click the link in your email to activate your account</span>
              </div>
              <p className="text-zinc-600 text-xs pl-5">
                Link expires in 24 hours
              </p>
            </div>
            <div className="space-y-2">
              <Button
                asChild
                className="w-full h-10 bg-white text-black font-semibold hover:bg-zinc-100 rounded-lg gap-2"
              >
                <Link to="/login">
                  Go to Login <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <button
                onClick={() => setSuccess(false)}
                className="w-full text-sm text-zinc-500 hover:text-zinc-300 transition-colors py-2"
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
    <div className="min-h-screen flex">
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

      <div className="flex-1 flex items-center justify-center p-8 bg-zinc-950 lg:bg-black">
        <div className="w-full max-w-sm space-y-8 animate-scale-in">
          <div className="lg:hidden text-center">
            <div className="text-4xl mb-2">🕊️</div>
            <h1 className="text-3xl font-bold text-white">Whisp</h1>
          </div>

          <div>
            <h2 className="text-2xl font-semibold text-white mb-1">
              Create an account
            </h2>
            <p className="text-zinc-500 text-sm">
              Join Whisp and share with friends
            </p>
          </div>

          {error && (
            <div className="rounded-lg border border-dashed border-red-500/40 bg-red-950/20 px-3 py-2.5 text-red-400 text-xs animate-scale-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="text-xs font-medium text-zinc-400"
              >
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                value={formData.username}
                onChange={handleChange}
                placeholder="johndoe"
                required
                minLength={3}
                maxLength={32}
                className="w-full h-10 px-3 rounded-lg bg-zinc-900 border border-zinc-800 text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600 transition-colors"
              />
            </div>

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
              <label
                htmlFor="password"
                className="text-xs font-medium text-zinc-400"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  minLength={6}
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
              {strength && (
                <div className="space-y-1">
                  <div className="h-1 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                      style={{ width: strength.width }}
                    />
                  </div>
                  <p className="text-xs text-zinc-500">{strength.label}</p>
                </div>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-10 bg-white text-black text-sm font-semibold hover:bg-zinc-100 transition-colors disabled:opacity-50 rounded-lg"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="h-4 w-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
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

          <p className="text-center text-sm text-zinc-500">
            Already have an account?{" "}
            <Link
              to="/login"
              className="text-white font-medium hover:underline transition-colors"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
