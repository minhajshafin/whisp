import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/userModel.js";
import TokenBlacklist from "../models/tokenBlacklistModel.js";

let ioInstance = null;
const userSockets = new Map(); // userId -> Set<socketId>

const addSocketForUser = (userId, socketId) => {
  const existing = userSockets.get(userId);
  if (existing) {
    existing.add(socketId);
    return existing.size === 1;
  }
  userSockets.set(userId, new Set([socketId]));
  return true;
};

const removeSocketForUser = (userId, socketId) => {
  const existing = userSockets.get(userId);
  if (!existing) return false;
  existing.delete(socketId);
  if (existing.size === 0) {
    userSockets.delete(userId);
    return true;
  }
  return false;
};

export const isUserOnline = (userId) => userSockets.has(userId?.toString());

export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

export const disconnectUserSockets = (userId) => {
  if (!ioInstance || !userId) return;
  ioInstance.in(`user:${userId.toString()}`).disconnectSockets(true);
};

export const getIO = () => ioInstance;

export const resetSocketState = () => {
  userSockets.clear();
  ioInstance = null;
};

export const initSocket = (httpServer, allowedOrigin) => {
  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigin || "http://localhost:5173",
      credentials: true,
      methods: ["GET", "POST"],
    },
  });

  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || "";
      const headerToken = authHeader.startsWith("Bearer ")
        ? authHeader.split(" ")[1]
        : null;
      const token = socket.handshake.auth?.token || headerToken;

      if (!token) {
        return next(new Error("Authentication required"));
      }

      const isBlacklisted = await TokenBlacklist.findOne({ token });
      if (isBlacklisted) {
        return next(new Error("Token is invalid"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select(
        "username friends blocked passwordChangedAt"
      );
      if (!user) {
        return next(new Error("User not found"));
      }

      if (user.passwordChangedAt) {
        const changedTimestamp = Math.floor(
          new Date(user.passwordChangedAt).getTime() / 1000
        );
        if (decoded.iat && decoded.iat < changedTimestamp) {
          return next(new Error("Token expired due to password change"));
        }
      }

      socket.userId = user._id.toString();
      socket.friendIds = (user.friends || []).map((id) => id.toString());
      return next();
    } catch {
      return next(new Error("Invalid authentication token"));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.userId;
    socket.join(`user:${userId}`);
    const becameOnline = addSocketForUser(userId, socket.id);

    try {
      const freshUser = await User.findById(userId).select("friends blocked");
      const blockedSet = new Set(
        (freshUser?.blocked || []).map((id) => id.toString())
      );
      const friendIds = (freshUser?.friends || [])
        .map((id) => id.toString())
        .filter((fid) => !blockedSet.has(fid));
      socket.friendIds = friendIds;

      const onlineFriends = friendIds.filter((fid) => isUserOnline(fid));
      socket.emit("presence:online", onlineFriends);

      if (becameOnline) {
        for (const fid of friendIds) {
          io.to(`user:${fid}`).emit("presence:update", {
            userId,
            online: true,
          });
        }
      }
    } catch {
      socket.emit("presence:online", []);
    }

    const emitTyping = async (receiverId, isTyping) => {
      if (!receiverId || !mongoose.Types.ObjectId.isValid(receiverId)) return;
      try {
        const currentUser = await User.findById(userId).select("friends blocked");
        const isFriend = (currentUser?.friends || []).some(
          (id) => id.toString() === receiverId
        );
        const isBlocked = (currentUser?.blocked || []).some(
          (id) => id.toString() === receiverId
        );
        if (isFriend && !isBlocked) {
          io.to(`user:${receiverId}`).emit("typing:update", {
            senderId: userId,
            isTyping,
          });
        }
      } catch {
        // ignore transient typing errors
      }
    };

    socket.on("typing:start", ({ receiverId } = {}) => {
      emitTyping(receiverId, true);
    });

    socket.on("typing:stop", ({ receiverId } = {}) => {
      emitTyping(receiverId, false);
    });

    socket.on("disconnect", async () => {
      const wentOffline = removeSocketForUser(userId, socket.id);
      if (wentOffline) {
        const friends = socket.friendIds || [];
        for (const fid of friends) {
          io.to(`user:${fid}`).emit("presence:update", {
            userId,
            online: false,
          });
        }
      }
    });
  });

  ioInstance = io;
  return io;
};
