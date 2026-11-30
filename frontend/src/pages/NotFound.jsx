import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import whispMascot from "@/assets/whisp-mascot.svg";

export default function NotFound() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4">
      <div className="nb-card-coral p-8 sm:p-10 max-w-md w-full text-center space-y-5 animate-scale-in">
        <div className="flex items-center justify-center gap-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--nb-ink)] border-[2.5px] border-[var(--nb-border-color)] shadow-[4px_4px_0_var(--nb-butter)] -rotate-6 p-2.5">
            <img
              src={whispMascot}
              alt=""
              className="w-full h-full object-contain"
            />
          </div>
          <span className="nb-pill px-4 py-1.5 text-sm bg-[var(--nb-butter)] shadow-[3px_3px_0_var(--nb-ink)] rotate-3">
            404 · LOST WHISP
          </span>
        </div>

        <h1 className="font-display text-3xl font-extrabold text-foreground">
          Page not found
        </h1>
        <p className="text-sm text-muted-foreground">
          That whisper seems to have drifted away from your circle.
        </p>
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link to="/timeline">Back to Timeline</Link>
        </Button>
      </div>
    </div>
  );
}
