import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import * as authAPI from "@/api/authAPI";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import whispMascot from "@/assets/whisp-mascot.svg";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function VerifyEmail() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading");
  const [message, setMessage] = useState("");

  const [resendEmail, setResendEmail] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendFeedback, setResendFeedback] = useState("");

  useEffect(() => {
    let timerId;
    const verify = async () => {
      try {
        const res = await authAPI.verifyEmail(token);
        setStatus("success");
        setMessage(res.data.message);
        timerId = setTimeout(() => {
          navigate("/login");
        }, 3000);
      } catch (error) {
        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "Failed to verify email. Please try again."
        );
      }
    };

    if (token) verify();
    return () => {
      if (timerId) clearTimeout(timerId);
    };
  }, [token, navigate]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResendLoading(true);
    setResendFeedback("");
    try {
      const res = await authAPI.resendVerification(resendEmail.trim());
      setResendFeedback(res.data.message);
    } catch (err) {
      setResendFeedback(
        err.response?.data?.message || "Failed to resend verification email."
      );
    } finally {
      setResendLoading(false);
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

      <Card className="w-full max-w-md shadow-[9px_9px_0_var(--nb-lavender)] animate-scale-in">
        <CardHeader>
          <span className="nb-pill px-3 py-1 text-[11px] bg-[var(--nb-sky)] w-fit mb-2">
            ACCOUNT CHECK
          </span>
          <h1
            data-slot="card-title"
            className="font-display text-2xl font-extrabold leading-none"
          >
            Email Verification
          </h1>
          <CardDescription>Verifying your email address...</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "loading" && (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-12 w-12 animate-spin text-foreground mb-4" />
              <p className="text-muted-foreground font-mono-label text-xs">
                Verifying your email...
              </p>
            </div>
          )}

          {status === "success" && (
            <Alert className="bg-[var(--nb-mint)] text-[var(--nb-ink)] border-[var(--nb-ink)] shadow-[4px_4px_0_var(--nb-ink)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--nb-ink)]" />
              <AlertDescription className="text-[var(--nb-ink)] font-medium">
                {message}
                <br />
                <span className="text-xs font-mono-label font-bold mt-2 inline-block">
                  Redirecting to login page...
                </span>
              </AlertDescription>
            </Alert>
          )}

          {status === "error" && (
            <>
              <Alert variant="destructive">
                <XCircle className="h-4 w-4" />
                <AlertDescription>{message}</AlertDescription>
              </Alert>

              <form onSubmit={handleResend} className="space-y-2.5 pt-2">
                <p className="text-xs text-muted-foreground">
                  Need a fresh link? Enter your email to resend verification:
                </p>
                <div className="flex gap-2">
                  <Input
                    type="email"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                  <Button type="submit" size="sm" disabled={resendLoading}>
                    {resendLoading ? "Sending..." : "Resend"}
                  </Button>
                </div>
                {resendFeedback && (
                  <p className="text-xs font-mono-label font-bold text-foreground">
                    {resendFeedback}
                  </p>
                )}
              </form>
            </>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-2">
          {status === "success" && (
            <Button asChild className="w-full">
              <Link to="/login">Go to Login</Link>
            </Button>
          )}
          {status === "error" && (
            <div className="flex gap-2.5 w-full">
              <Button asChild className="flex-1" variant="outline">
                <Link to="/login">Back to Login</Link>
              </Button>
              <Button asChild className="flex-1" variant="secondary">
                <Link to="/register">Register</Link>
              </Button>
            </div>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
