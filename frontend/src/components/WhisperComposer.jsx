import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Send, Sparkles, Image, Smile } from "lucide-react";

export default function WhisperComposer({ onSubmit, isSubmitting }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState("");
  const [isFocused, setIsFocused] = useState(false);

  const maxLength = 280;
  const remaining = maxLength - content.length;
  const isOverLimit = remaining < 0;
  const isEmpty = content.trim().length === 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (isEmpty) {
      setError("Please write something before posting");
      return;
    }

    if (isOverLimit) {
      setError(`Your whisper is ${Math.abs(remaining)} characters too long`);
      return;
    }

    try {
      await onSubmit(content.trim());
      setContent("");
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to post whisper");
    }
  };

  return (
    <Card className={`mb-6 neo-card-dot transition-all duration-200`}>
      <CardContent className="pt-5 px-5 pb-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <Textarea
              placeholder="What's on your mind?"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              disabled={isSubmitting}
              className="min-h-[100px] resize-none text-sm neo-border bg-transparent focus:border-zinc-400/40 dark:focus:border-zinc-500/40 transition-all text-neo-primary placeholder:text-neo-muted"
            />
            {isFocused && isEmpty && (
              <div className="absolute bottom-3 left-3 flex items-center gap-1 text-neo-muted animate-scale-in pointer-events-none">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="text-xs font-medium">
                  Share something amazing
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Action buttons (placeholder for future features) */}
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-neo-muted hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                  disabled
                  title="Coming soon"
                >
                  <Image className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0 hover:bg-zinc-100 dark:hover:bg-zinc-900 text-neo-muted hover:text-zinc-700 dark:hover:text-zinc-300 transition-colors"
                  disabled
                  title="Coming soon"
                >
                  <Smile className="h-3.5 w-3.5" />
                </Button>
              </div>

              <div className="h-3 w-px bg-zinc-200 dark:bg-zinc-800"></div>

              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-medium px-2.5 py-1 rounded-full transition-all ${
                    isOverLimit
                      ? "bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400 ring-1 ring-red-200 dark:ring-red-900"
                      : remaining < 20
                      ? "bg-orange-50 dark:bg-orange-950/30 text-orange-600 dark:text-orange-400 ring-1 ring-orange-200 dark:ring-orange-900"
                      : "bg-zinc-100 dark:bg-zinc-900 text-neo-muted"
                  }`}
                >
                  {remaining}
                </span>
                {!isEmpty && (
                  <span className="text-xs text-neo-muted animate-scale-in flex items-center gap-1">
                    <span className="w-1 h-1 rounded-full bg-zinc-300 dark:bg-zinc-700"></span>
                    {content.trim().split(/\s+/).length} words
                  </span>
                )}
              </div>
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || isEmpty || isOverLimit}
              className="gap-2 btn-glass-mono h-8 px-4 text-xs font-medium disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Posting
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  Post
                </>
              )}
            </Button>
          </div>

          {error && (
            <Alert
              variant="destructive"
              className="animate-scale-in text-xs py-2"
            >
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
