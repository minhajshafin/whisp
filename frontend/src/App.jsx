import { Outlet } from "react-router-dom";
import Navbar from "@/components/Navbar";

export default function App() {
  return (
    <div className="min-h-screen text-gray-900">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
