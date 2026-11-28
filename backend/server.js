import dotenv from "dotenv";
import connectDB from "./config/db.js";
import { createApp } from "./app.js";

dotenv.config();

const app = createApp();

const start = async () => {
  try {
    await connectDB();
    const PORT = process.env.PORT || 5000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  } catch (err) {
    console.error("Failed to start server:", err?.message || err);
    process.exit(1);
  }
};

start();
