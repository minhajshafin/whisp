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
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Email Verification</CardTitle>
          <CardDescription>Verifying your email address...</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status === "loading" && (
            <div className="flex flex-col items-center justify-center py-8">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Verifying your email...</p>
            </div>
          )}

          {status === "success" && (
            <Alert className="border-green-500 bg-green-50 dark:bg-green-950/30">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-300">
                {message}
                <br />
                <span className="text-sm text-green-600 dark:text-green-400 mt-2 inline-block">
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

              <form onSubmit={handleResend} className="space-y-2 pt-2">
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
                  <p className="text-xs text-muted-foreground">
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
            <div className="flex gap-2 w-full">
              <Button asChild className="flex-1" variant="outline">
                <Link to="/login">Back to Login</Link>
              </Button>
              <Button asChild className="flex-1" variant="outline">
                <Link to="/register">Register</Link>
              </Button>
            </div>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
