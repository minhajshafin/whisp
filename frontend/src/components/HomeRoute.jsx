import { useAuth } from "@/hooks/useAuth";
import MainLayout from "@/layouts/MainLayout";
import Timeline from "@/pages/Timeline";
import Landing from "@/pages/Landing";

export default function HomeRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-current border-r-transparent align-[-0.125em] motion-reduce:animate-[spin_1.5s_linear_infinite]" />
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Landing />;
  }

  return (
    <MainLayout>
      <Timeline />
    </MainLayout>
  );
}
