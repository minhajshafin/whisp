# Whisp Backend API

Node.js, Express 5, MongoDB, and Socket.IO backend powering Whisp’s friend-only microblogging feeds, authentication flows, notifications, and real-time direct messaging.

---

## Tech Stack

| Component | Package / Version |
| --- | --- |
| **Runtime** | Node.js ESM (`"type": "module"`) |
| **HTTP Server** | Express 5.1 (`createApp()` in [app.js](./app.js)) |
| **Database** | MongoDB + Mongoose 8.19 |
| **Real-Time** | Socket.IO 4.8 ([services/socketService.js](./services/socketService.js)) |
| **Auth & Crypto** | `jsonwebtoken`, `bcryptjs`, Node `crypto` |
| **Email Delivery** | `nodemailer` (Gmail SMTP) + native `fetch` HTTPS providers (Resend, Brevo, Webhook relay) |
| **Security** | `helmet`, `cors`, `express-rate-limit` |
| **Testing** | Built-in Node test runner (`node --test`) |

---

## Prerequisites

- **Node.js** v18+ (Node 20+ recommended for built-in `fetch` / `AbortSignal.timeout`)
- **MongoDB** (Atlas cluster or local `mongod`)

---

## Setup & Environment Variables

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Server starts on `http://localhost:5000` by default (`process.env.PORT || 5000`).

### Environment Reference ([.env.example](./.env.example))

| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URI` | Yes | MongoDB connection string (e.g. `mongodb+srv://.../whisp`) |
| `JWT_SECRET` | Yes | Secret used to sign and verify 30-day JWTs |
| `PORT` | No | Listening port (defaults to `5000`; PaaS hosts like Render inject `PORT` automatically) |
| `CLIENT_URL` | Yes | Frontend origin allowed by CORS, Socket.IO, and verification/reset email links (defaults to `http://localhost:5173`; trailing slashes are stripped automatically) |
| `NODE_ENV` | No | `development`, `production`, or `test` (prints fallback verification/reset links in console during `development`) |
| `EMAIL_USER` | SMTP / Brevo | Gmail address or Brevo sender address |
| `EMAIL_PASS` | SMTP only | Gmail 16-char App Password (used with `nodemailer` when no HTTPS provider is set) |
| `RESEND_API_KEY` | Optional | Enables HTTPS delivery via `https://api.resend.com/emails` (takes 1st priority) |
| `BREVO_API_KEY` | Optional | Enables HTTPS delivery via `https://api.brevo.com/v3/smtp/email` (takes 2nd priority; requires `EMAIL_FROM` or `EMAIL_USER`) |
| `EMAIL_WEBHOOK_URL` | Optional | Enables HTTPS delivery via JSON POST webhook—e.g. Google Apps Script relay (takes 3rd priority) |
| `EMAIL_WEBHOOK_SECRET` | Optional | Shared secret included in webhook POST payload (`{ to, subject, html, secret }`) |
| `EMAIL_FROM` | Optional | Explicit sender address for Resend/Brevo |

---

## Scripts

```bash
npm start      # Run production server (node server.js)
npm run dev    # Run watch mode in development (NODE_ENV=development node --watch server.js)
npm test       # Run automated test suite (tests/*.test.js)
npm run smoke  # Run live integration smoke test against a running server + DB (scripts/liveSmoke.js)
```

---

## REST API Reference

Base URL: `/api` (plus `GET /` → `"Welcome to Whisp API!"`).

All protected endpoints require:
```http
Authorization: Bearer <jwt_token>
```

### Health

| Method | Endpoint | Auth | Response |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public (before rate limiter) | `200 { "status": "ok" }` |

### Auth (`/api/auth`)

> Strict rate limit: **15 requests / 15 minutes** per IP applies to `login`, `register`, `resend-verification`, `forgot-password`, and `reset-password`.

| Method | Endpoint | Auth | Notes |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Validates username (3–32), email, password (6–64); sends verification email; returns `201` **without a JWT** until verified |
| `POST` | `/api/auth/login` | Public | Requires verified email (`403 { requiresVerification: true }` if unverified); returns user + 30d JWT |
| `POST` | `/api/auth/logout` | Protected | Adds current JWT to `TokenBlacklist` until its `exp` |
| `GET` | `/api/auth/verify-email/:token` | Public | Verifies token (24h expiry) and marks `isEmailVerified: true` |
| `POST` | `/api/auth/resend-verification` | Public | Regenerates verification token and resends email |
| `POST` | `/api/auth/forgot-password` | Public | Always returns generic `200` message; stores SHA-256 hashed 1h reset token and emails raw token |
| `POST` | `/api/auth/reset-password/:token` | Public | Validates new password (6–64) and token; updates password (`passwordChangedAt` invalidates older JWTs) |

*(Legacy `/api/users/login` and `/api/users/register` routes are disabled.)*

### Users (`/api/users`)

All routes below require authentication:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/users/search?q=<query>` | Search non-blocked users by partial username |
| `GET` | `/api/users/search/:username` | Exact/lookup search by username |
| `GET` | `/api/users/:id` | Profile metadata, counts (`friendCount`, `whisperCount`, `mutualFriendsWithRequester`), and `relationship` flags |
| `PUT` | `/api/users/me` | Update `username`, `bio`, and `avatar` URL (allows clearing `bio` and `avatar` to `""`) |
| `PUT` | `/api/users/me/password` | Change password, blacklist current token, disconnect active sockets, return `{ requireReauth: true }` |
| `DELETE` | `/api/users/me` | Delete account and cascade-clean friendships, requests, blocks, whispers, and messages |
| `POST` | `/api/users/block/:userId` | Block user and sever friendship/pending requests |
| `POST` | `/api/users/unblock/:userId` | Unblock user |
| `GET` | `/api/users/blocked` | List currently blocked users |

### Whispers (`/api/whispers`)

All whisper endpoints require authentication and enforce **strict friend-only visibility** plus bidirectional block filtering:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/whispers` | Accessible whispers for current user (`page`, `limit` up to 50) |
| `GET` | `/api/whispers/timeline` | Self + accepted friends’ whispers; supports `?page=1&limit=10&q=<keyword>` |
| `GET` | `/api/whispers/user/:userId` | Whispers authored by `userId` (`403` if viewer is not friends with non-blocked owner) |
| `POST` | `/api/whispers` | Create whisper (`content`, max 280 chars) |
| `GET` | `/api/whispers/:id` | Single whisper with populated author, comments, and replies |
| `PUT` | `/api/whispers/:id` | Edit whisper (owner only) |
| `DELETE` | `/api/whispers/:id` | Delete whisper (owner only) |
| `POST` | `/api/whispers/:id/like` | Toggle like (emits `whisper_like` notification if not self) |
| `POST` | `/api/whispers/:id/dislike` | Toggle dislike |
| `POST` | `/api/whispers/:id/comment` | Add comment (`text`, max 500 chars) |
| `PUT` | `/api/whispers/:id/comment/:commentId` | Edit comment (owner only) |
| `DELETE` | `/api/whispers/:id/comment/:commentId` | Delete comment (comment owner or whisper owner) |
| `POST` | `/api/whispers/:id/comment/:commentId/like` | Toggle like on comment |
| `POST` | `/api/whispers/:id/comment/:commentId/dislike` | Toggle dislike on comment |
| `POST` | `/api/whispers/:id/comment/:commentId/reply` | Reply to comment (`text`, max 500 chars) |
| `PUT` | `/api/whispers/:id/comment/:commentId/reply/:replyId` | Edit reply (owner only) |
| `DELETE` | `/api/whispers/:id/comment/:commentId/reply/:replyId` | Delete reply |
| `POST` | `/api/whispers/:id/comment/:commentId/reply/:replyId/like` | Toggle like on reply |
| `POST` | `/api/whispers/:id/comment/:commentId/reply/:replyId/dislike` | Toggle dislike on reply |

### Friends (`/api/friends`)

All routes require authentication (`GET /api/friends/friends` strips private fields like `email` and `blocked`):

| Method | Endpoint | Payload / Params | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/friends/request` | `{ receiverId }` | Send friend request (creates `friend_request` notification) |
| `POST` | `/api/friends/accept` | `{ senderId }` | Accept request (creates `friend_accepted` notification) |
| `POST` | `/api/friends/reject` | `{ senderId }` | Reject incoming request |
| `POST` | `/api/friends/cancel` | `{ receiverId }` | Cancel outgoing request |
| `GET` | `/api/friends/friends` | — | List accepted friends |
| `GET` | `/api/friends/requests` | — | List incoming friend requests |
| `GET` | `/api/friends/outgoing` | — | List outgoing friend requests |
| `GET` | `/api/friends/mutual/:friendId` | — | Mutual friends between current user and `friendId` |
| `DELETE` | `/api/friends/:friendId` | — | Remove friend |

### Messages (`/api/messages`)

All routes require authentication (messaging is restricted to accepted, non-blocked friends):

| Method | Endpoint | Payload / Params | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/messages/unread` | — | Unread counts (`{ total, byFriend }`) |
| `GET` | `/api/messages/conversations` | — | Friend conversation summary list with last message & unread badge counts |
| `GET` | `/api/messages/:friendId` | — | Fetch conversation messages with `friendId` |
| `POST` | `/api/messages` | `{ receiverId, content }` | Send DM and emit `message:new` to both users via Socket.IO |
| `PUT` | `/api/messages/:friendId/read` | — | Mark incoming messages from `friendId` as read and emit `message:read` + `conversation:read` |

### Notifications (`/api/notifications`)

| Method | Endpoint | Query / Params | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/notifications` | `?limit=25` | Return `{ notifications, unreadCount }` |
| `PUT` | `/api/notifications/read-all` | — | Mark all notifications read |
| `PUT` | `/api/notifications/:id/read` | — | Mark a single notification read |
| `DELETE` | `/api/notifications` | — | Clear all notifications for current user |

---

## Real-Time Protocol (`Socket.IO`)

Initialized in [server.js](./server.js) and configured in [services/socketService.js](./services/socketService.js):

- **Handshake Auth**: Clients pass `auth: { token }` (or `Authorization: Bearer <token>`). Rejects missing, expired, blacklisted, or pre-`passwordChangedAt` tokens.
- **Rooms**: Each authenticated socket joins `user:<userId>`.

### Events

| Direction | Event | Payload | Behavior |
| --- | --- | --- | --- |
| Client → Server | `typing:start` | `{ receiverId }` | Relays `typing:update` (`{ senderId, isTyping: true }`) only if friends & unblocked |
| Client → Server | `typing:stop` | `{ receiverId }` | Relays `typing:update` (`{ senderId, isTyping: false }`) |
| Server → Client | `presence:online` | `string[]` (friend IDs) | Sent immediately after connection with currently online friends |
| Server → Client | `presence:update` | `{ userId, online }` | Broadcast to friends when a user connects first socket or disconnects last socket |
| Server → Client | `typing:update` | `{ senderId, isTyping }` | Forwarded typing state from a friend |
| Server → Client | `message:new` | `Message` doc | Emitted to both sender and receiver on DM creation |
| Server → Client | `message:read` | `{ readerId, readAt }` | Emitted to sender when receiver marks messages read |
| Server → Client | `conversation:read` | `{ friendId }` | Emitted across reader’s tabs to sync unread counts |
| Server → Client | `notification:new` | `Notification` doc | Emitted to recipient on likes, comments, replies, and friend actions |

---

## Security Features

- **Rate Limiting** ([app.js](./app.js)):
  - Global `/api` limiter: **200 requests / 15 minutes** per IP (`trust proxy: 1` enabled for Render/reverse proxies).
  - Auth endpoints (`/login`, `/register`, `/resend-verification`, `/forgot-password`, `/reset-password`): **15 requests / 15 minutes** per IP.
- **JWT + Blacklist + Password Rotation**:
  - [authMiddleware.js](./middleware/authMiddleware.js) verifies JWT signature, checks `TokenBlacklist`, verifies user existence, and rejects tokens with `iat < passwordChangedAt`.
- **Safe Email Auth & Error Handling**:
  - Malformed JSON returns `400 { message: "Invalid JSON payload" }`.
  - HTML values inside emails are escaped (`escapeHtml`).

---

## Data Models

| Model | File | Key Fields |
| --- | --- | --- |
| `User` | [models/userModel.js](./models/userModel.js) | `username`, `email`, `password`, `bio`, `avatar`, `friends[]`, `friendRequests[]`, `blocked[]`, `isEmailVerified`, `emailVerificationToken`, `emailVerificationExpires`, `passwordResetToken`, `passwordResetExpires`, `passwordChangedAt` |
| `Whisper` | [models/whisperModel.js](./models/whisperModel.js) | `user`, `content` (max 280), `likes[]`, `dislikes[]`, `comments[]` (max 500, nested `replies[]`), `editedAt`, virtual `points`, indexes on `createdAt` & `(user, createdAt)` |
| `Message` | [models/messageModel.js](./models/messageModel.js) | `sender`, `receiver`, `content` (max 1000), `readAt`, `createdAt` |
| `Notification` | [models/notificationModel.js](./models/notificationModel.js) | `recipient`, `actor`, `type` (`friend_request`, `friend_accepted`, `whisper_like`, `comment`, `reply`, `comment_like`, `reply_like`), `whisper`, `message`, `read` |
| `TokenBlacklist` | [models/tokenBlacklistModel.js](./models/tokenBlacklistModel.js) | `token`, `expiresAt` (TTL index) |

---

## Project Structure

```text
backend/
├── config/
│   └── db.js
├── controllers/
│   ├── authController.js
│   ├── friendController.js
│   ├── messageController.js
│   ├── notificationController.js
│   ├── userController.js
│   └── whisperController.js
├── middleware/
│   └── authMiddleware.js
├── models/
│   ├── messageModel.js
│   ├── notificationModel.js
│   ├── tokenBlacklistModel.js
│   ├── userModel.js
│   └── whisperModel.js
├── routes/
│   ├── authRoutes.js
│   ├── friendRoutes.js
│   ├── messageRoutes.js
│   ├── notificationRoutes.js
│   ├── userRoutes.js
│   └── whisperRoutes.js
├── scripts/
│   └── liveSmoke.js
├── services/
│   ├── emailService.js
│   ├── notificationService.js
│   └── socketService.js
├── tests/
│   ├── api.test.js
│   └── emailService.test.js
├── .env.example
├── app.js
├── package.json
└── server.js
```

---

## Testing

Run the automated test suite (`16` tests across [tests/api.test.js](./tests/api.test.js) and [tests/emailService.test.js](./tests/emailService.test.js)):

```bash
npm test
```

Run end-to-end smoke checks against a live server + database:

```bash
npm run smoke
```

---

## Deployment (Render)

1. Create a **Web Service** on Render pointing to your repo with:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
2. Add environment variables (`MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV=production`).
3. **Email on Render Free Tier**: Render blocks outbound SMTP ports (`25`, `465`, `587`), so configure one of the HTTPS transports (`EMAIL_WEBHOOK_URL` + `EMAIL_WEBHOOK_SECRET`, `RESEND_API_KEY`, or `BREVO_API_KEY`) rather than `EMAIL_PASS`.
4. **Staying Warm**: Render free services sleep after 15 minutes of inactivity. Ping `GET /api/health` every 10 minutes via a free monitor (e.g., cron-job.org / UptimeRobot) during demos—`/api/health` runs before `apiLimiter` and does not query MongoDB.
