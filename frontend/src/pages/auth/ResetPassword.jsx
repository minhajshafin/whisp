import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import * as authAPI from "@/api/authAPI";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import whispMascot from "@/assets/whisp-mascot.png";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.resetPassword(token, newPassword);
      setMessage(res.data.message);
      setTimeout(() => navigate("/login"), 2000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen nb-canvas-dots flex flex-col items-center justify-center p-4 gap-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--nb-ink)] text-[var(--nb-cream)] border-2 border-[var(--nb-border-color)] shadow-[4px_4px_0_var(--nb-butter)] font-display font-extrabold text-lg"
      >
        <img src={whispMascot} alt="" className="w-6 h-6 object-contain" />
        <span>WHISP</span>
      </Link>

      <Card className="w-full max-w-md shadow-[9px_9px_0_var(--nb-coral)] animate-scale-in">
        <CardHeader>
          <span className="nb-pill px-3 py-1 text-[11px] bg-[var(--nb-lavender)] w-fit mb-2">
            NEW PASSWORD
          </span>
          <h1
            data-slot="card-title"
            className="font-display text-2xl font-extrabold leading-none"
          >
            Reset Password
          </h1>
          <CardDescription>
            Choose a new password for your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {message && (
              <Alert className="bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-ink)]">
                <AlertDescription className="text-[var(--nb-ink)] font-medium">
                  {message}
                </AlertDescription>
              </Alert>
            )}
            <div className="space-y-1.5">
              <Label
                htmlFor="new-pw"
                className="font-mono-label text-xs font-bold uppercase"
              >
                New Password
              </Label>
              <Input
                id="new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={6}
                maxLength={64}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="confirm-pw"
                className="font-mono-label text-xs font-bold uppercase"
              >
                Confirm Password
              </Label>
              <Input
                id="confirm-pw"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                minLength={6}
                maxLength={64}
                required
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={loading}>
              {loading ? "Resetting..." : "Reset Password"}
            </Button>
          </form>
        </CardContent>
        <CardFooter>
          <Link
            to="/login"
            className="text-xs font-mono-label font-bold text-muted-foreground hover:text-foreground underline underline-offset-4 mx-auto"
          >
            ← Back to Login
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
