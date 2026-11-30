import { Suspense, lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import PublicLayout from "@/layouts/PublicLayout";
import MainLayout from "@/layouts/MainLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import GuestOnlyRoute from "@/components/GuestOnlyRoute";
import HomeRoute from "@/components/HomeRoute";
import PageLoader from "@/components/PageLoader";

const Login = lazy(() => import("@/pages/auth/Login"));
const Register = lazy(() => import("@/pages/auth/Register"));
const VerifyEmail = lazy(() => import("@/pages/auth/VerifyEmail"));
const ForgotPassword = lazy(() => import("@/pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/auth/ResetPassword"));
const Timeline = lazy(() => import("@/pages/Timeline"));
const WhisperDetail = lazy(() => import("@/pages/WhisperDetail"));
const Profile = lazy(() => import("@/pages/Profile"));
const Friends = lazy(() => import("@/pages/Friends"));
const Messages = lazy(() => import("@/pages/Messages"));
const Settings = lazy(() => import("@/pages/Settings"));
const NotFound = lazy(() => import("@/pages/NotFound"));

const lazyEl = (element) => (
  <Suspense fallback={<PageLoader />}>{element}</Suspense>
);

const router = createBrowserRouter([
  // Smart root route: Landing for guests, MainLayout + Timeline for authenticated users
  {
    path: "/",
    element: <HomeRoute />,
  },

  // Public routes (no navbar)
  {
    element: <PublicLayout />,
    children: [
      {
        path: "/login",
        element: <GuestOnlyRoute>{lazyEl(<Login />)}</GuestOnlyRoute>,
      },
      {
        path: "/register",
        element: <GuestOnlyRoute>{lazyEl(<Register />)}</GuestOnlyRoute>,
      },
      { path: "/verify-email/:token", element: lazyEl(<VerifyEmail />) },
      {
        path: "/forgot-password",
        element: <GuestOnlyRoute>{lazyEl(<ForgotPassword />)}</GuestOnlyRoute>,
      },
      {
        path: "/reset-password/:token",
        element: <GuestOnlyRoute>{lazyEl(<ResetPassword />)}</GuestOnlyRoute>,
      },
    ],
  },

  // Private (main) routes with navbar
  {
    element: <MainLayout />,
    children: [
      {
        path: "/timeline",
        element: <ProtectedRoute>{lazyEl(<Timeline />)}</ProtectedRoute>,
      },
      {
        path: "/whispers/:id",
        element: <ProtectedRoute>{lazyEl(<WhisperDetail />)}</ProtectedRoute>,
      },
      {
        path: "/profile/:id",
        element: <ProtectedRoute>{lazyEl(<Profile />)}</ProtectedRoute>,
      },
      {
        path: "/friends/:friendId?",
        element: <ProtectedRoute>{lazyEl(<Friends />)}</ProtectedRoute>,
      },
      {
        path: "/messages/:friendId?",
        element: <ProtectedRoute>{lazyEl(<Messages />)}</ProtectedRoute>,
      },
      {
        path: "/settings",
        element: <ProtectedRoute>{lazyEl(<Settings />)}</ProtectedRoute>,
      },
      {
        path: "*",
        element: <ProtectedRoute>{lazyEl(<NotFound />)}</ProtectedRoute>,
      },
    ],
  },
]);

export default router;
