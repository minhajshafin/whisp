import { createBrowserRouter } from "react-router-dom";
import PublicLayout from "@/layouts/PublicLayout";
import MainLayout from "@/layouts/MainLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import GuestOnlyRoute from "@/components/GuestOnlyRoute";
import HomeRoute from "@/components/HomeRoute";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import VerifyEmail from "@/pages/auth/VerifyEmail";
import ForgotPassword from "@/pages/auth/ForgotPassword";
import ResetPassword from "@/pages/auth/ResetPassword";
import Timeline from "@/pages/Timeline";
import WhisperDetail from "@/pages/WhisperDetail";
import Profile from "@/pages/Profile";
import Friends from "@/pages/Friends";
import Messages from "@/pages/Messages";
import Settings from "@/pages/Settings";
import NotFound from "@/pages/NotFound";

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
        element: (
          <GuestOnlyRoute>
            <Login />
          </GuestOnlyRoute>
        ),
      },
      {
        path: "/register",
        element: (
          <GuestOnlyRoute>
            <Register />
          </GuestOnlyRoute>
        ),
      },
      { path: "/verify-email/:token", element: <VerifyEmail /> },
      {
        path: "/forgot-password",
        element: (
          <GuestOnlyRoute>
            <ForgotPassword />
          </GuestOnlyRoute>
        ),
      },
      {
        path: "/reset-password/:token",
        element: (
          <GuestOnlyRoute>
            <ResetPassword />
          </GuestOnlyRoute>
        ),
      },
    ],
  },

  // Private (main) routes with navbar
  {
    element: <MainLayout />,
    children: [
      {
        path: "/timeline",
        element: (
          <ProtectedRoute>
            <Timeline />
          </ProtectedRoute>
        ),
      },
      {
        path: "/whispers/:id",
        element: (
          <ProtectedRoute>
            <WhisperDetail />
          </ProtectedRoute>
        ),
      },
      {
        path: "/profile/:id",
        element: (
          <ProtectedRoute>
            <Profile />
          </ProtectedRoute>
        ),
      },
      {
        path: "/friends/:friendId?",
        element: (
          <ProtectedRoute>
            <Friends />
          </ProtectedRoute>
        ),
      },
      {
        path: "/messages/:friendId?",
        element: (
          <ProtectedRoute>
            <Messages />
          </ProtectedRoute>
        ),
      },
      {
        path: "/settings",
        element: (
          <ProtectedRoute>
            <Settings />
          </ProtectedRoute>
        ),
      },
      {
        path: "*",
        element: (
          <ProtectedRoute>
            <NotFound />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

export default router;
