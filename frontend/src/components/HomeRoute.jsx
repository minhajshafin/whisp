import { Suspense, lazy } from "react";
import { useAuth } from "@/hooks/useAuth";
import MainLayout from "@/layouts/MainLayout";
import PageLoader from "@/components/PageLoader";

const Landing = lazy(() => import("@/pages/Landing"));
const Timeline = lazy(() => import("@/pages/Timeline"));

export default function HomeRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (!user) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Landing />
      </Suspense>
    );
  }

  return (
    <MainLayout>
      <Suspense fallback={<PageLoader />}>
        <Timeline />
      </Suspense>
    </MainLayout>
  );
}
