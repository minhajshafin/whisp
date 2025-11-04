import { useState, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import { AuthContext } from "@/context/AuthContext";
import axiosInstance from "@/api/axiosInstance";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail } from "lucide-react";

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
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
      await axiosInstance.post("/auth/resend-verification", {
        email: formData.email,
      });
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
    try {
      const res = await axiosInstance.post("/auth/login", formData);
      const { _id, username, email, token } = res.data || {};
      const userPayload = _id && username ? { _id, username, email } : null;
      login(userPayload, token);
      navigate("/timeline");
    } catch (err) {
      const errorData = err.response?.data;
      if (errorData?.requiresVerification) {
        setNeedsVerification(true);
      }
      setError(errorData?.message || "Login failed");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-zinc-50 dark:bg-zinc-950">
      {/* Subtle gradient accent */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.05),transparent_50%)]"></div>

      <Card className="w-full max-w-md shadow-sm z-10 neo-card-dot animate-scale-in">
        <CardContent className="p-8 space-y-6">
          {/* Logo and Title */}
          <div className="text-center space-y-3">
            <div className="text-4xl mb-2 opacity-60">🕊️</div>
            <h2 className="text-2xl font-semibold text-neo-primary">
              Welcome Back
            </h2>
            <p className="text-xs text-neo-muted">Sign in to your account</p>
          </div>

          {error && (
            <Alert
              variant={needsVerification ? "default" : "destructive"}
              className="animate-scale-in text-xs py-2"
            >
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {needsVerification && (
            <Alert className="animate-scale-in accent-border bg-violet-50/50 dark:bg-violet-950/20 text-xs py-2">
              <Mail className="h-3.5 w-3.5" />
              <AlertDescription>
                Please check your email for the verification link.
                {resendSuccess ? (
                  <span className="block mt-1.5 text-green-600 dark:text-green-400 font-medium">
                    ✓ Verification email sent
                  </span>
                ) : (
                  <Button
                    variant="link"
                    size="sm"
                    className="p-0 h-auto mt-1.5 text-violet-600 dark:text-violet-400 text-xs"
                    onClick={handleResendVerification}
                    disabled={resendLoading}
                  >
                    {resendLoading ? "Sending..." : "Resend verification →"}
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="email"
                className="text-xs font-medium text-neo-secondary"
              >
                Email
              </Label>
              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                className="h-9 neo-border bg-transparent focus:border-zinc-400/40 dark:focus:border-zinc-500/40 transition-all text-sm text-neo-primary"
                placeholder="your@email.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="password"
                className="text-xs font-medium text-neo-secondary"
              >
                Password
              </Label>
              <Input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                className="h-9 neo-border bg-transparent focus:border-zinc-400/40 dark:focus:border-zinc-500/40 transition-all text-sm text-neo-primary"
                placeholder="••••••••"
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full h-9 btn-glass-mono text-sm font-medium disabled:opacity-50"
            >
              Sign In
            </Button>
          </form>

          <div className="my-4 h-px bg-transparent"></div>

          <p className="text-center text-xs text-neo-muted">
            Don't have an account?{" "}
            <Link
              to="/register"
              className="accent-primary hover:underline font-medium transition-all"
            >
              Create one
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
