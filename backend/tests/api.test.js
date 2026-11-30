import { describe, it, before, after, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import User from "../models/userModel.js";
import Whisper from "../models/whisperModel.js";
import Message from "../models/messageModel.js";
import Notification from "../models/notificationModel.js";
import TokenBlacklist from "../models/tokenBlacklistModel.js";
import { initSocket, resetSocketState } from "../services/socketService.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-key-whisp";

const makeObjectId = () => new mongoose.Types.ObjectId();

const makeQuery = (result) => {
  const q = {
    select: () => q,
    populate: () => q,
    sort: () => q,
    skip: () => q,
    limit: () => q,
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  return q;
};

describe("Whisp Backend API & Privacy Guarantees", () => {
  let server;
  let baseUrl;

  before(async () => {
    const app = createApp();
    server = http.createServer(app);
    initSocket(server, "http://localhost:5173");
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    resetSocketState();
    await new Promise((resolve) => server.close(resolve));
  });

  afterEach(() => {
    mock.restoreAll();
  });

  it("registers Whisper schema indexes before model compilation", () => {
    const indexes = Whisper.schema.indexes();
    const keys = indexes.map(([spec]) => JSON.stringify(spec));
    assert.ok(keys.includes(JSON.stringify({ createdAt: -1 })));
    assert.ok(keys.includes(JSON.stringify({ user: 1, createdAt: -1 })));
  });

  it("responds 200 on GET /api/health and 400 on malformed JSON", async () => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok" });

    const badJson = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    assert.equal(badJson.status, 400);
  });

  it("disables legacy unverified /api/users/login and /api/users/register routes", async () => {
    const uid = makeObjectId();
    const token = jwt.sign({ id: uid.toString() }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    const unauthLogin = await fetch(`${baseUrl}/api/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "a@b.com", password: "password123" }),
    });
    assert.equal(unauthLogin.status, 401);

    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", () =>
      makeQuery({ _id: uid, username: "alice" })
    );

    const reg = await fetch(`${baseUrl}/api/users/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ username: "abc", email: "a@b.com", password: "password123" }),
    });
    const login = await fetch(`${baseUrl}/api/users/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ email: "a@b.com", password: "password123" }),
    });
    assert.equal(reg.status, 404);
    assert.equal(login.status, 404);
  });

  it("requires authentication on all whisper endpoints (strictly friend-based)", async () => {
    const userId = makeObjectId().toString();
    const res1 = await fetch(`${baseUrl}/api/whispers`);
    const res2 = await fetch(`${baseUrl}/api/whispers/user/${userId}`);
    const res3 = await fetch(`${baseUrl}/api/whispers/timeline`);
    assert.equal(res1.status, 401);
    assert.equal(res2.status, 401);
    assert.equal(res3.status, 401);
  });

  it("does not issue a JWT on /api/auth/register before email verification", async () => {
    mock.method(User, "findOne", async () => null);
    mock.method(User, "create", async (doc) => ({
      _id: makeObjectId(),
      username: doc.username,
      email: doc.email,
      isEmailVerified: false,
    }));

    const res = await fetch(`${baseUrl}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: "cozyfriend",
        email: "Friend@Example.com",
        password: "password123",
      }),
    });

    assert.equal(res.status, 201);
    const body = await res.json();
    assert.equal(body.isEmailVerified, false);
    assert.equal(body.email, "friend@example.com");
    assert.equal(body.token, undefined);
  });

  it("rejects blacklisted tokens and pre-password-change tokens in auth middleware", async () => {
    const uid = makeObjectId();
    const token = jwt.sign({ id: uid.toString() }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    mock.method(TokenBlacklist, "findOne", async () => ({ token }));
    const blockedRes = await fetch(`${baseUrl}/api/friends/friends`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(blockedRes.status, 401);

    mock.restoreAll();
    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", () =>
      makeQuery({
        _id: uid,
        username: "alice",
        passwordChangedAt: new Date(Date.now() + 60_000),
      })
    );
    const staleRes = await fetch(`${baseUrl}/api/friends/friends`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(staleRes.status, 401);
  });

  it("blocks non-friends from viewing a user's whispers and populates comments for friends", async () => {
    const viewerId = makeObjectId();
    const strangerId = makeObjectId();
    const friendId = makeObjectId();
    const token = jwt.sign({ id: viewerId.toString() }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", (id) => {
      const sid = id.toString();
      if (sid === viewerId.toString()) {
        return makeQuery({
          _id: viewerId,
          username: "viewer",
          friends: [friendId],
          blocked: [],
        });
      }
      if (sid === strangerId.toString()) {
        return makeQuery({
          _id: strangerId,
          username: "stranger",
          friends: [],
          blocked: [],
        });
      }
      return makeQuery({
        _id: friendId,
        username: "buddy",
        friends: [viewerId],
        blocked: [],
      });
    });

    const forbidden = await fetch(
      `${baseUrl}/api/whispers/user/${strangerId.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    assert.equal(forbidden.status, 403);

    const whisperId = makeObjectId();
    const commentId = makeObjectId();
    const replyId = makeObjectId();
    mock.method(Whisper, "find", () =>
      makeQuery([
        {
          _id: whisperId,
          content: "hello friends",
          user: { _id: friendId, username: "buddy", avatar: "https://example.com/a.png" },
          likes: [viewerId],
          dislikes: [],
          createdAt: new Date("2026-01-01T00:00:00Z"),
          editedAt: null,
          comments: [
            {
              _id: commentId,
              text: "nice post",
              user: { _id: viewerId, username: "viewer", avatar: "" },
              likes: [friendId],
              dislikes: [],
              createdAt: new Date("2026-01-01T00:01:00Z"),
              replies: [
                {
                  _id: replyId,
                  text: "thanks!",
                  user: { _id: friendId, username: "buddy", avatar: "" },
                  likes: [],
                  dislikes: [],
                  createdAt: new Date("2026-01-01T00:02:00Z"),
                },
              ],
            },
          ],
        },
      ])
    );

    const allowed = await fetch(
      `${baseUrl}/api/whispers/user/${friendId.toString()}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    assert.equal(allowed.status, 200);
    const data = await allowed.json();
    assert.equal(data.length, 1);
    assert.equal(data[0].comments[0].user.username, "viewer");
    assert.equal(data[0].comments[0].points, 1);
    assert.equal(data[0].comments[0].replies[0].user.username, "buddy");
  });

  it("allows clearing bio and avatar to empty strings in PUT /api/users/me", async () => {
    const uid = makeObjectId();
    const token = jwt.sign({ id: uid.toString() }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    const userDoc = {
      _id: uid,
      username: "alice",
      email: "alice@example.com",
      bio: "old bio",
      avatar: "https://example.com/old.png",
      friends: [],
      async save() {
        return this;
      },
    };

    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", () => makeQuery(userDoc));

    const res = await fetch(`${baseUrl}/api/users/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ bio: "", avatar: "" }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.bio, "");
    assert.equal(body.avatar, "");
  });

  it("enforces owner-only edit and delete on whispers", async () => {
    const ownerId = makeObjectId();
    const otherId = makeObjectId();
    const whisperId = makeObjectId();
    const otherToken = jwt.sign(
      { id: otherId.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );
    const ownerToken = jwt.sign(
      { id: ownerId.toString() },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    let deleted = false;
    const whisperDoc = {
      _id: whisperId,
      user: ownerId,
      content: "original",
      likes: [],
      dislikes: [],
      comments: [],
      editedAt: null,
      createdAt: new Date(),
      async save() {
        return this;
      },
      async deleteOne() {
        deleted = true;
      },
    };

    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", (id) =>
      makeQuery({ _id: id, username: id.toString() === ownerId.toString() ? "owner" : "other" })
    );
    mock.method(Whisper, "findById", () => makeQuery(whisperDoc));
    mock.method(Notification, "deleteMany", async () => ({ deletedCount: 0 }));

    const forbiddenEdit = await fetch(`${baseUrl}/api/whispers/${whisperId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${otherToken}`,
      },
      body: JSON.stringify({ content: "hacked" }),
    });
    assert.equal(forbiddenEdit.status, 403);

    const allowedEdit = await fetch(`${baseUrl}/api/whispers/${whisperId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ownerToken}`,
      },
      body: JSON.stringify({ content: "updated thought" }),
    });
    assert.equal(allowedEdit.status, 200);
    const updated = await allowedEdit.json();
    assert.equal(updated.content, "updated thought");
    assert.ok(updated.editedAt);

    const forbiddenDelete = await fetch(`${baseUrl}/api/whispers/${whisperId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert.equal(forbiddenDelete.status, 403);

    const allowedDelete = await fetch(`${baseUrl}/api/whispers/${whisperId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(allowedDelete.status, 200);
    assert.equal(deleted, true);
  });

  it("does not leak friend email or blocked lists on GET /api/friends/friends", async () => {
    const uid = makeObjectId();
    const fid = makeObjectId();
    const token = jwt.sign({ id: uid.toString() }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", (id) => {
      if (id.toString() === uid.toString()) {
        return makeQuery({
          _id: uid,
          username: "me",
          blocked: [],
          friends: [{ _id: fid, username: "pal", avatar: "https://example.com/p.png" }],
        });
      }
      return makeQuery({ _id: uid, username: "me" });
    });

    const res = await fetch(`${baseUrl}/api/friends/friends`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(res.status, 200);
    const list = await res.json();
    assert.equal(list.length, 1);
    assert.equal(list[0].username, "pal");
    assert.equal(list[0].email, undefined);
    assert.equal(list[0].blocked, undefined);
  });

  it("returns notifications and unread counts on /api/notifications and /api/messages/unread", async () => {
    const uid = makeObjectId();
    const fid = makeObjectId();
    const notifId = makeObjectId();
    const token = jwt.sign({ id: uid.toString() }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", () =>
      makeQuery({ _id: uid, username: "alice" })
    );
    mock.method(Notification, "find", () =>
      makeQuery([
        {
          _id: notifId,
          recipient: uid,
          actor: { _id: fid, username: "bob", avatar: "" },
          type: "comment",
          message: "hi!",
          read: false,
          createdAt: new Date(),
        },
      ])
    );
    mock.method(Notification, "countDocuments", async () => 1);
    mock.method(Message, "aggregate", async () => [{ _id: fid, count: 3 }]);

    const [notifRes, unreadRes] = await Promise.all([
      fetch(`${baseUrl}/api/notifications`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
      fetch(`${baseUrl}/api/messages/unread`, {
        headers: { Authorization: `Bearer ${token}` },
      }),
    ]);

    assert.equal(notifRes.status, 200);
    const notifBody = await notifRes.json();
    assert.equal(notifBody.unreadCount, 1);
    assert.equal(notifBody.notifications[0].actor.username, "bob");

    assert.equal(unreadRes.status, 200);
    const unreadBody = await unreadRes.json();
    assert.equal(unreadBody.totalUnread, 3);
    assert.equal(unreadBody.byFriend[fid.toString()], 3);
  });

  it("rejects unauthenticated Socket.IO polling handshake", async () => {
    const sidRes = await fetch(
      `${baseUrl}/socket.io/?EIO=4&transport=polling`
    );
    assert.equal(sidRes.status, 200);
    const sidText = await sidRes.text();
    const sidJson = JSON.parse(sidText.slice(1));

    const connectRes = await fetch(
      `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${encodeURIComponent(
        sidJson.sid
      )}`,
      {
        method: "POST",
        body: "40",
      }
    );
    assert.equal(connectRes.status, 200);

    const pollRes = await fetch(
      `${baseUrl}/socket.io/?EIO=4&transport=polling&sid=${encodeURIComponent(
        sidJson.sid
      )}`
    );
    const pollBody = await pollRes.text();
    assert.ok(pollBody.includes("Authentication required"));
  });

  it("supports timeline keyword search q and conversations summary endpoint", async () => {
    const uid = makeObjectId();
    const fid = makeObjectId();
    const token = jwt.sign({ id: uid.toString() }, process.env.JWT_SECRET, {
      expiresIn: "1d",
    });

    let capturedFilter = null;
    mock.method(TokenBlacklist, "findOne", async () => null);
    mock.method(User, "findById", (id) => {
      if (id.toString() === uid.toString()) {
        return makeQuery({
          _id: uid,
          username: "alice",
          friends: [{ _id: fid, username: "bob", avatar: "" }],
          blocked: [],
        });
      }
      return makeQuery({ _id: id });
    });
    mock.method(User, "find", () => makeQuery([]));
    mock.method(Whisper, "countDocuments", async () => 0);
    mock.method(Whisper, "find", (filter) => {
      capturedFilter = filter;
      return makeQuery([]);
    });

    const feedRes = await fetch(
      `${baseUrl}/api/whispers/timeline?q=${encodeURIComponent("coffee.*")}&page=1&limit=5`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    assert.equal(feedRes.status, 200);
    assert.ok(capturedFilter?.content?.$regex instanceof RegExp);
    assert.equal(capturedFilter.content.$regex.test("coffee.*"), true);
    assert.equal(capturedFilter.content.$regex.test("coffeeeee"), false);

    mock.method(Message, "aggregate", async (pipeline) => {
      const hasGroupBySender = pipeline.some((stage) => stage.$group?._id === "$sender");
      if (hasGroupBySender) return [{ _id: fid, count: 2 }];
      return [
        {
          _id: fid,
          content: "latest hello",
          sender: fid,
          createdAt: new Date("2026-01-01T10:00:00Z"),
        },
      ];
    });

    const convRes = await fetch(`${baseUrl}/api/messages/conversations`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(convRes.status, 200);
    const convs = await convRes.json();
    assert.equal(convs.length, 1);
    assert.equal(convs[0].username, "bob");
    assert.equal(convs[0].unreadCount, 2);
    assert.equal(convs[0].lastMessage.content, "latest hello");
  });
});
