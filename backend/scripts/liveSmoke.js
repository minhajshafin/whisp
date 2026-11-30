import http from "http";
import assert from "node:assert/strict";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { createRequire } from "node:module";
import connectDB from "../config/db.js";
import { createApp } from "../app.js";
import { initSocket, resetSocketState } from "../services/socketService.js";
import User from "../models/userModel.js";
import Whisper from "../models/whisperModel.js";
import Message from "../models/messageModel.js";
import Notification from "../models/notificationModel.js";
import TokenBlacklist from "../models/tokenBlacklistModel.js";

dotenv.config();
// Avoid sending real SMTP bounce emails during automated smoke runs
process.env.EMAIL_USER = "";
process.env.EMAIL_PASS = "";
process.env.NODE_ENV = "test";

const require = createRequire(import.meta.url);
const { io } = require("../../frontend/node_modules/socket.io-client/build/cjs/index.js");

const waitForEvent = (socket, event, predicate = () => true, timeoutMs = 5000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off(event, onEvent);
      reject(new Error(`Timed out waiting for socket event "${event}"`));
    }, timeoutMs);

    const onEvent = (payload) => {
      if (predicate(payload)) {
        clearTimeout(timer);
        socket.off(event, onEvent);
        resolve(payload);
      }
    };
    socket.on(event, onEvent);
  });

const api = async (baseUrl, path, { method = "GET", token, body } = {}) => {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
};

const runSmoke = async () => {
  const tag = Date.now();
  const aliceCreds = {
    username: `smoke_a_${tag}`,
    email: `smoke_a_${tag}@smoke.invalid`,
    password: "SmokePassword123!",
  };
  const bobCreds = {
    username: `smoke_b_${tag}`,
    email: `smoke_b_${tag}@smoke.invalid`,
    password: "SmokePassword123!",
  };

  let server;
  let socketA;
  let socketB;
  let aliceId;
  let bobId;
  let aliceToken;
  let bobToken;
  const createdTokens = [];

  try {
    await connectDB();
    const app = createApp();
    server = http.createServer(app);
    initSocket(server, "http://localhost:5173");

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;
    console.log(`[1] Booted ephemeral server on ${baseUrl}`);

    // 1. Health check
    const health = await api(baseUrl, "/api/health");
    assert.equal(health.status, 200);
    assert.equal(health.data.status, "ok");

    // 2. Register Alice & Bob (verify no JWT issued before email verification)
    const regA = await api(baseUrl, "/api/auth/register", {
      method: "POST",
      body: aliceCreds,
    });
    const regB = await api(baseUrl, "/api/auth/register", {
      method: "POST",
      body: bobCreds,
    });
    assert.equal(regA.status, 201);
    assert.equal(regB.status, 201);
    assert.equal(regA.data.token, undefined);
    assert.equal(regB.data.token, undefined);
    aliceId = regA.data._id;
    bobId = regB.data._id;
    console.log("[2] Registered unverified users without issuing JWTs");

    // 3. Login before verification must fail with 403
    const unverifiedLogin = await api(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { email: aliceCreds.email, password: aliceCreds.password },
    });
    assert.equal(unverifiedLogin.status, 403);
    assert.equal(unverifiedLogin.data.requiresVerification, true);

    // 4. Verify emails via token persisted in MongoDB
    const [docA, docB] = await Promise.all([
      User.findById(aliceId),
      User.findById(bobId),
    ]);
    assert.ok(docA?.emailVerificationToken);
    assert.ok(docB?.emailVerificationToken);

    const verA = await api(
      baseUrl,
      `/api/auth/verify-email/${docA.emailVerificationToken}`
    );
    const verB = await api(
      baseUrl,
      `/api/auth/verify-email/${docB.emailVerificationToken}`
    );
    assert.equal(verA.status, 200);
    assert.equal(verB.status, 200);
    console.log("[3] Verified both emails via persisted tokens");

    // 5. Login both users
    const loginA = await api(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { email: aliceCreds.email, password: aliceCreds.password },
    });
    const loginB = await api(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { email: bobCreds.email, password: bobCreds.password },
    });
    assert.equal(loginA.status, 200);
    assert.equal(loginB.status, 200);
    aliceToken = loginA.data.token;
    bobToken = loginB.data.token;
    createdTokens.push(aliceToken, bobToken);
    console.log("[4] Logged in Alice & Bob");

    // 6. Connect real Socket.IO clients
    socketA = io(baseUrl, { auth: { token: aliceToken }, transports: ["websocket"] });
    socketB = io(baseUrl, { auth: { token: bobToken }, transports: ["websocket"] });
    await Promise.all([
      waitForEvent(socketA, "connect"),
      waitForEvent(socketB, "connect"),
    ]);
    console.log("[5] Connected Alice & Bob via Socket.IO");

    // 7. Stranger check: Bob cannot view Alice's whispers before becoming friends
    const strangerCheck = await api(baseUrl, `/api/whispers/user/${aliceId}`, {
      token: bobToken,
    });
    assert.equal(strangerCheck.status, 403);

    // 8. Friend request + real-time notification
    const reqNotifPromise = waitForEvent(
      socketB,
      "notification:new",
      (n) => n.type === "friend_request"
    );
    const friendReq = await api(baseUrl, "/api/friends/request", {
      method: "POST",
      token: aliceToken,
      body: { receiverId: bobId },
    });
    assert.equal(friendReq.status, 200);
    const reqNotif = await reqNotifPromise;
    assert.equal(reqNotif.actor.username, aliceCreds.username);

    const acceptNotifPromise = waitForEvent(
      socketA,
      "notification:new",
      (n) => n.type === "friend_accepted"
    );
    const friendAcc = await api(baseUrl, "/api/friends/accept", {
      method: "POST",
      token: bobToken,
      body: { senderId: aliceId },
    });
    assert.equal(friendAcc.status, 200);
    await acceptNotifPromise;
    console.log("[6] Verified friend request/accept + real-time notifications");

    // 9. Whisper create, edit, like, comment, reply, and populated profile feed
    const createdWhisper = await api(baseUrl, "/api/whispers", {
      method: "POST",
      token: aliceToken,
      body: { content: "hello inner circle" },
    });
    assert.equal(createdWhisper.status, 201);
    const whisperId = createdWhisper.data._id;

    const editedWhisper = await api(baseUrl, `/api/whispers/${whisperId}`, {
      method: "PUT",
      token: aliceToken,
      body: { content: "hello inner circle (edited)" },
    });
    assert.equal(editedWhisper.status, 200);
    assert.ok(editedWhisper.data.editedAt);

    const likeNotifPromise = waitForEvent(
      socketA,
      "notification:new",
      (n) => n.type === "whisper_like" && n.whisper === whisperId
    );
    const liked = await api(baseUrl, `/api/whispers/${whisperId}/like`, {
      method: "POST",
      token: bobToken,
    });
    assert.equal(liked.status, 200);
    assert.equal(liked.data.points, 1);
    await likeNotifPromise;

    const commentNotifPromise = waitForEvent(
      socketA,
      "notification:new",
      (n) => n.type === "comment" && n.whisper === whisperId
    );
    const commentRes = await api(
      baseUrl,
      `/api/whispers/${whisperId}/comment`,
      {
        method: "POST",
        token: bobToken,
        body: { text: "first comment!" },
      }
    );
    assert.equal(commentRes.status, 201);
    const commentId = commentRes.data.comment._id;
    await commentNotifPromise;

    const replyNotifPromise = waitForEvent(
      socketB,
      "notification:new",
      (n) => n.type === "reply" && n.whisper === whisperId
    );
    const replyRes = await api(
      baseUrl,
      `/api/whispers/${whisperId}/comment/${commentId}/reply`,
      {
        method: "POST",
        token: aliceToken,
        body: { text: "welcome!" },
      }
    );
    assert.equal(replyRes.status, 201);
    await replyNotifPromise;

    const profileFeed = await api(baseUrl, `/api/whispers/user/${aliceId}`, {
      token: bobToken,
    });
    assert.equal(profileFeed.status, 200);
    assert.equal(profileFeed.data.length, 1);
    assert.equal(profileFeed.data[0].comments[0].user.username, bobCreds.username);
    assert.equal(
      profileFeed.data[0].comments[0].replies[0].user.username,
      aliceCreds.username
    );

    const searchFeed = await api(
      baseUrl,
      "/api/whispers/timeline?q=edited&page=1&limit=10",
      { token: bobToken }
    );
    assert.equal(searchFeed.status, 200);
    assert.equal(searchFeed.data.data.length, 1);
    console.log("[7] Verified whisper CRUD, keyword search, comments/replies, and notifications");

    // 10. Real-time DM + conversations summary + unread badge + read receipt
    const dmPromise = waitForEvent(
      socketB,
      "message:new",
      (m) => m.sender === aliceId && m.receiver === bobId
    );
    const dmRes = await api(baseUrl, "/api/messages", {
      method: "POST",
      token: aliceToken,
      body: { receiverId: bobId, content: "yo bob!" },
    });
    assert.equal(dmRes.status, 201);
    const liveDm = await dmPromise;
    assert.equal(liveDm.content, "yo bob!");

    const convList = await api(baseUrl, "/api/messages/conversations", {
      token: bobToken,
    });
    assert.equal(convList.status, 200);
    assert.equal(convList.data.length, 1);
    assert.equal(convList.data[0].lastMessage.content, "yo bob!");
    assert.equal(convList.data[0].unreadCount, 1);

    const unreadBefore = await api(baseUrl, "/api/messages/unread", {
      token: bobToken,
    });
    assert.equal(unreadBefore.status, 200);
    assert.equal(unreadBefore.data.totalUnread, 1);
    assert.equal(unreadBefore.data.byFriend[aliceId], 1);

    const readEventPromise = waitForEvent(
      socketA,
      "message:read",
      (p) => p.readerId === bobId
    );
    const conv = await api(baseUrl, `/api/messages/${aliceId}`, {
      token: bobToken,
    });
    assert.equal(conv.status, 200);
    assert.equal(conv.data.length, 1);
    await readEventPromise;

    const unreadAfter = await api(baseUrl, "/api/messages/unread", {
      token: bobToken,
    });
    assert.equal(unreadAfter.status, 200);
    assert.equal(unreadAfter.data.totalUnread, 0);
    console.log("[8] Verified real-time DM delivery, unread counts, and read receipts");

    // 11. Logout blacklists token
    const logoutRes = await api(baseUrl, "/api/auth/logout", {
      method: "POST",
      token: aliceToken,
    });
    assert.equal(logoutRes.status, 200);
    const afterLogout = await api(baseUrl, "/api/whispers/timeline", {
      token: aliceToken,
    });
    assert.equal(afterLogout.status, 401);

    // Re-login Alice to test DELETE /api/users/me cleanup
    const reloginA = await api(baseUrl, "/api/auth/login", {
      method: "POST",
      body: { email: aliceCreds.email, password: aliceCreds.password },
    });
    assert.equal(reloginA.status, 200);
    aliceToken = reloginA.data.token;
    createdTokens.push(aliceToken);
    console.log("[9] Verified logout token blacklisting");

    // 12. Delete both smoke users via API
    const delA = await api(baseUrl, "/api/users/me", {
      method: "DELETE",
      token: aliceToken,
    });
    const delB = await api(baseUrl, "/api/users/me", {
      method: "DELETE",
      token: bobToken,
    });
    assert.equal(delA.status, 200);
    assert.equal(delB.status, 200);
    console.log("[10] Cleaned up ephemeral test accounts via DELETE /api/users/me");
  } finally {
    if (socketA) socketA.disconnect();
    if (socketB) socketB.disconnect();
    if (server) {
      resetSocketState();
      await new Promise((resolve) => server.close(resolve));
    }

    // Defensive DB cleanup in case any step failed mid-run
    const ids = [aliceId, bobId].filter(Boolean);
    if (mongoose.connection.readyState === 1) {
      if (ids.length > 0) {
        await Promise.all([
          Whisper.deleteMany({ user: { $in: ids } }),
          Message.deleteMany({
            $or: [{ sender: { $in: ids } }, { receiver: { $in: ids } }],
          }),
          Notification.deleteMany({
            $or: [{ recipient: { $in: ids } }, { actor: { $in: ids } }],
          }),
          User.deleteMany({ _id: { $in: ids } }),
        ]);
      }
      if (createdTokens.length > 0) {
        await TokenBlacklist.deleteMany({ token: { $in: createdTokens } });
      }
      await mongoose.disconnect();
    }
  }

  console.log("✅ LIVE MONGODB & SOCKET.IO SMOKE TEST PASSED!");
};

runSmoke().catch((err) => {
  console.error("❌ LIVE SMOKE TEST FAILED:", err);
  process.exit(1);
});
