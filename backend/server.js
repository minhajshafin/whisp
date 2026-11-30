import http from "http";
import dotenv from "dotenv";
import connectDB from "./config/db.js";
import { createApp } from "./app.js";
import { initSocket } from "./services/socketService.js";

dotenv.config();

const app = createApp();
const httpServer = http.createServer(app);
const allowedOrigin = (process.env.CLIENT_URL || "http://localhost:5173")
  .trim()
  .replace(/\/+$/, "");
initSocket(httpServer, allowedOrigin);

const start = async () => {
  try {
    await connectDB();
    const PORT = process.env.PORT || 5000;
    httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error("Failed to start server:", err?.message || err);
    process.exit(1);
  }
};

start();
