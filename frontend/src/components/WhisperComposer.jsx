import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Send, Sparkles } from "lucide-react";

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
    <Card className="mb-6 shadow-[8px_8px_0_var(--nb-coral)]">
      <CardContent className="pt-0 px-5 pb-0 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="nb-pill px-3 py-1 text-[11px] bg-[var(--nb-butter)]">
            NEW WHISP
          </span>
          <span className="nb-pill px-2.5 py-0.5 text-[10px] bg-secondary text-secondary-foreground border-[var(--nb-border-color)]">
            TEXT ONLY
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <Textarea
              placeholder="Share a thought with your friends..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              disabled={isSubmitting}
              className="min-h-[104px] resize-none text-sm"
            />
            {isFocused && isEmpty && (
              <div className="absolute bottom-3 left-3.5 flex items-center gap-1.5 text-muted-foreground animate-scale-in pointer-events-none">
                <Sparkles className="h-3.5 w-3.5" />
                <span className="text-xs font-mono-label font-bold">
                  Friends-only circle
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2">
              <span
                className={`text-xs font-mono-label font-bold px-2.5 py-1 rounded-full border-2 transition-colors ${
                  isOverLimit
                    ? "bg-[var(--nb-coral)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
                    : remaining < 20
                    ? "bg-[var(--nb-peach)] text-[var(--nb-ink)] border-[var(--nb-ink)]"
                    : "bg-secondary text-secondary-foreground border-[var(--nb-border-color)]"
                }`}
              >
                {remaining} left
              </span>
              {!isEmpty && (
                <span className="text-xs font-mono-label text-muted-foreground animate-scale-in">
                  {content.trim().split(/\s+/).length} words
                </span>
              )}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || isEmpty || isOverLimit}
              className="gap-2"
            >
              {isSubmitting ? (
                <>
                  <span className="h-3.5 w-3.5 border-2 border-[var(--nb-ink)]/30 border-t-[var(--nb-ink)] rounded-full animate-spin" />
                  <span>Posting</span>
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Post</span>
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
