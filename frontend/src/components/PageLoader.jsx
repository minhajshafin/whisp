/**
 * Shared full-viewport loading state for auth guards and lazy-loaded routes.
 */
export default function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center nb-canvas-dots">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
        <p className="mt-2 font-mono-label text-xs font-bold text-muted-foreground">
          Loading...
        </p>
      </div>
    </div>
  );
}
