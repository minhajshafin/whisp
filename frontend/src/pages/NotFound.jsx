import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-4">
      <p className="text-4xl mb-3">🕊️</p>
      <h1 className="text-2xl font-bold text-foreground mb-2">
        Page not found
      </h1>
      <p className="text-sm text-muted-foreground mb-6">
        That whisper seems to have drifted away.
      </p>
      <Button asChild>
        <Link to="/timeline">Back to Timeline</Link>
      </Button>
    </div>
  );
}
