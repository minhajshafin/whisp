import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import "./global.css";
import router from "./router.jsx";
import { AuthProvider } from "@/context/AuthContext.jsx";
import { ThemeProvider } from "@/context/ThemeContext.jsx";
import { SocketProvider } from "@/context/SocketContext.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <RouterProvider router={router} />
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>
);
