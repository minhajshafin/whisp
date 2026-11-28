import { describe, it, before, after, afterEach, mock } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import User from "../models/userModel.js";
import Whisper from "../models/whisperModel.js";
import TokenBlacklist from "../models/tokenBlacklistModel.js";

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
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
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
});
