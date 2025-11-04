import { useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "@/api/axiosInstance";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Mail } from "lucide-react";

const Register = () => {
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    try {
      const res = await axiosInstance.post("/auth/register", formData);
      setRegisteredEmail(formData.email);
      setSuccess(true);
      setFormData({ username: "", email: "", password: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-zinc-50 dark:bg-zinc-950">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.05),transparent_50%)]"></div>

        <Card className="w-full max-w-md shadow-sm z-10 neo-card-dot animate-scale-in">
          <CardContent className="p-8 space-y-6">
            <div className="text-center">
              <div className="mx-auto w-14 h-14 accent-bg rounded-full flex items-center justify-center mb-4 glow-sm">
                <Mail className="h-6 w-6 text-white" />
              </div>
              <h2 className="text-2xl font-semibold text-neo-primary mb-2">
                Check Your Email
              </h2>
              <p className="text-xs text-neo-muted">
                We've sent a verification link to
              </p>
              <p className="accent-primary font-medium mt-1.5 text-sm">
                {registeredEmail}
              </p>
            </div>

            <Alert className="accent-border bg-violet-50/50 dark:bg-violet-950/20 animate-scale-in text-xs py-2">
              <AlertDescription className="text-center text-neo-secondary">
                Click the verification link to activate your account
                <span className="block mt-1.5 text-neo-muted">
                  Link expires in 24 hours
                </span>
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Button
                asChild
                className="w-full h-9 btn-glass-mono text-sm font-medium"
              >
                <Link to="/login">Go to Login →</Link>
              </Button>
              <Button
                variant="outline"
                className="w-full h-9 neo-border hover:bg-zinc-100 dark:hover:bg-zinc-900 text-sm btn-neo"
                onClick={() => setSuccess(false)}
              >
                Register Another Account
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-zinc-50 dark:bg-zinc-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.05),transparent_50%)]"></div>

      <Card className="w-full max-w-md shadow-sm z-10 neo-card-dot animate-scale-in">
        <CardContent className="p-8 space-y-6">
          {/* Logo and Title */}
          <div className="text-center space-y-3">
            <div className="text-4xl mb-2 opacity-60">🕊️</div>
            <h2 className="text-2xl font-semibold text-neo-primary">
              Join Whisp
            </h2>
            <p className="text-xs text-neo-muted">
              Create your account to get started
            </p>
          </div>

          {error && (
            <Alert
              variant="destructive"
              className="animate-scale-in text-xs py-2"
            >
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label
                htmlFor="username"
                className="text-xs font-medium text-neo-secondary"
              >
                Username
              </Label>
              <Input
                id="username"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className="h-9 neo-border bg-transparent focus:border-zinc-400/40 dark:focus:border-zinc-500/40 transition-all text-sm text-neo-primary"
                placeholder="johndoe"
                required
              />
            </div>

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
                minLength={6}
                required
              />
              <p className="text-xs text-neo-muted">At least 6 characters</p>
            </div>

            <Button
              type="submit"
              className="w-full h-9 btn-glass-mono text-sm font-medium disabled:opacity-50"
            >
              Create Account
            </Button>
          </form>

          <div className="my-4 h-px bg-transparent"></div>

          <p className="text-center text-xs text-neo-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              className="accent-primary hover:underline font-medium transition-all"
            >
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Register;
