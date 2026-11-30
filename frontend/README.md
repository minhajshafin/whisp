# Whisp Frontend

A colorful **Neo-Brutalist** single-page application for Whisp—combining an animated GSAP/Lenis guest landing experience with a fast, snappy React app for whispers, nested replies, real-time Socket.IO messaging, friend circles, and notifications.

---

## Tech Stack

| Layer | Libraries |
| --- | --- |
| **Core** | React 19, Vite 7 (`@vitejs/plugin-react-swc`), React Router 7 |
| **Styling & UI** | Tailwind CSS v4 (`@tailwindcss/vite`), `tw-animate-css`, Radix UI (`dialog`, `label`, `slot`), `class-variance-authority`, `lucide-react` |
| **Motion** | `gsap` + `@gsap/react` (ScrollTrigger), `lenis` (Landing page only) |
| **Networking & State** | Axios (`axiosInstance`), Socket.IO Client 4.8, React Contexts (`AuthContext`, `SocketContext`, `ThemeContext`) |
| **Dates & Tooling** | `date-fns`, ESLint 9 (`eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`) |

---

## Prerequisites

- **Node.js** v18+ (v20+ recommended)
- Running Whisp backend (defaults to `http://localhost:5000/api`; see [backend README](../backend/README.md))

---

## Setup & Environment Variables

```bash
cd frontend
npm install
npm run dev
```

The dev server starts at `http://localhost:5173`.

### Connecting to a Remote Backend

API calls and WebSockets both read `VITE_API_BASE_URL`:

- [src/api/axiosInstance.js](./src/api/axiosInstance.js): defaults to `"http://localhost:5000/api"`
- [src/context/SocketContext.jsx](./src/context/SocketContext.jsx): strips any trailing `/api` from `VITE_API_BASE_URL` to connect to the backend Socket.IO origin

Create `frontend/.env` when pointing at a non-local backend:

```env
VITE_API_BASE_URL=https://your-backend-service.onrender.com/api
```

---

## Scripts

```bash
npm run dev      # Start Vite dev server with HMR
npm run build    # Production bundle output to dist/
npm run preview  # Serve dist/ locally for smoke testing
npm run lint     # Run ESLint across the frontend
```

---

## Architecture & Routing

### Code Splitting (`React.lazy`)

Routes in [src/router.jsx](./src/router.jsx) and [src/components/HomeRoute.jsx](./src/components/HomeRoute.jsx) are lazy-loaded behind `<Suspense fallback={<PageLoader />}>`:

- Logged-out visitors on `/` load the `Landing` chunk (`Landing.jsx`, `Landing.css`, `gsap`, `lenis`, and landing artwork).
- Logged-in users load only the core app shell (`Timeline`, `Profile`, `Friends`, `Messages`, `Settings`, `WhisperDetail`) without downloading GSAP/Lenis or landing styles.

### Route Map

| Path | Guard | Component | Purpose |
| --- | --- | --- | --- |
| `/` | `HomeRoute` | `Landing` (guest) / `MainLayout` + `Timeline` (auth) | Context-aware entry point |
| `/login` | `GuestOnlyRoute` | `pages/auth/Login` | Sign in + verification resend prompt |
| `/register` | `GuestOnlyRoute` | `pages/auth/Register` | Account creation + email check state |
| `/verify-email/:token` | Public | `pages/auth/VerifyEmail` | Token verification confirmation |
| `/forgot-password` | `GuestOnlyRoute` | `pages/auth/ForgotPassword` | Request password reset email |
| `/reset-password/:token` | `GuestOnlyRoute` | `pages/auth/ResetPassword` | Set a new password |
| `/timeline` | `ProtectedRoute` | `pages/Timeline` | Friend feed, composer, search, quick circle cards |
| `/whispers/:id` | `ProtectedRoute` | `pages/WhisperDetail` | Single whisper + nested comment/reply thread |
| `/profile/:id` | `ProtectedRoute` | `pages/Profile` | User profile, bio/avatar editor, friend actions, block/unblock |
| `/friends/:friendId?` | `ProtectedRoute` | `pages/Friends` | Accepted friends, incoming/outgoing requests, mutuals |
| `/messages/:friendId?` | `ProtectedRoute` | `pages/Messages` | Real-time 1-to-1 DMs, typing indicators, online status |
| `/settings` | `ProtectedRoute` | `pages/Settings` | Light/Dark/System theme picker, password change, account deletion |
| `*` | `ProtectedRoute` | `pages/NotFound` | Neo-Brutalist 404 screen |

---

## State Management & Real-Time Layer

### `AuthContext` ([src/context/AuthContext.jsx](./src/context/AuthContext.jsx))
- Hydrates `user` and `token` from `localStorage`.
- Attaches `Authorization: Bearer <token>` on every Axios request via [axiosInstance.js](./src/api/axiosInstance.js).
- Listens for global `whisp:unauthorized` custom events (dispatched on protected `401` responses, e.g., invalidated sessions after logout or password change) to clear local state cleanly.

### `SocketContext` ([src/context/SocketContext.jsx](./src/context/SocketContext.jsx))
- Connects to Socket.IO whenever a valid user token exists (`auth: { token }`).
- Loads initial unread message counts, recent notifications, and pending friend request count in parallel on login.
- Tracks live state for:
  - `onlineFriendIds` (`presence:online`, `presence:update`)
  - `unreadByFriend` & `totalUnreadMessages` (`message:new`, `message:read`, `conversation:read`)
  - `notifications` & `unreadNotifications` (`notification:new`)
  - `typing` emission helpers (`emitTypingStart`, `emitTypingStop`, `typing:update`)
  - Lightweight event subscription (`subscribe(event, handler)`) consumed by `Messages.jsx` and `Friends.jsx`.

### `ThemeContext` ([src/context/ThemeContext.jsx](./src/context/ThemeContext.jsx))
- Supports `"light"`, `"dark"`, and `"system"` modes persisted to `localStorage`.
- Paired with a blocking pre-hydration inline script in [index.html](./index.html) that sets `.dark` on `<html>` before first paint to prevent theme flicker.

---

## Design System & Styling

### Global Neo-Brutalist Tokens ([src/global.css](./src/global.css))
Uses perceptually uniform `oklch()` colors and thick offset shadows across both light and dark modes:

- **Base Neutrals**: `--nb-ink`, `--nb-ink-soft`, `--nb-cream`, `--nb-paper`, `--nb-surface`
- **Electric Accents**: `--nb-mint`, `--nb-butter`, `--nb-coral`, `--nb-sky`, `--nb-lavender`, `--nb-peach`
- **Typography**: `Bricolage Grotesque` (`--font-display`), `Space Grotesk` (`--font-body`), `Space Mono` (`--font-mono`)
- **Reusable Classes**: `.nb-canvas-dots`, `.nb-card`, `.nb-card-coral`, `.nb-card-sky`, `.nb-card-lavender`, `.nb-card-interactive`, `.nb-pill`, `.nb-input`, `.nb-divider`, `.nb-skeleton`
- **Accessibility & Motion**: Respects `prefers-reduced-motion`, includes `@media (forced-colors: active)` overrides, and sets responsive `scroll-padding-top` for the sticky navbar.

### Landing Page ([src/pages/Landing.jsx](./src/pages/Landing.jsx) & [src/pages/Landing.css](./src/pages/Landing.css))
- Scoped under `.whisp-landing` and aliased to `--nb-*` daylight tokens so the marketing page remains vibrant even if the user has dark mode enabled in the OS/app.
- **Sections**: Sticky dark navbar (`WHISP` mascot + anchor links) → Split Neo-Brutalist Hero → Feature Bento (`#features`) → Real-time Chat Preview (`#realtime`) → Interactive Theme Lab (`#theme-lab`) → Viewport-fitted Final Card Stack (`01`/`02`/`03` interactive deal) & minimal footer.

### Responsive Navbar ([src/components/Navbar.jsx](./src/components/Navbar.jsx))
- **Mobile (`< 768px`)**: Compact 2-row layout—Row 1 keeps branding on the left and Search toggle, Notifications bell, and Account menu popover on the right (`>= 42px` touch targets); Row 2 renders a balanced 3-tab primary bar (`Timeline`, `Friends`, `Chats`). Tapping search expands an inline search bar directly below Row 1.
- **Desktop (`>= 768px`)**: Collapses back into a single horizontal bar using the same semantic `<nav aria-label="Primary">` tree with `aria-current="page"` state hooks.

---

## Project Structure

```text
frontend/
├── public/
│   ├── apple-touch-icon.png
│   ├── favicon.svg
│   ├── og-image.png
│   └── whisp-mascot.svg
├── src/
│   ├── api/
│   │   ├── authAPI.js
│   │   ├── axiosInstance.js
│   │   ├── friendAPI.js
│   │   ├── messageAPI.js
│   │   ├── notificationAPI.js
│   │   ├── userAPI.js
│   │   └── whisperAPI.js
│   ├── assets/
│   │   └── whisp-mascot.svg
│   ├── components/
│   │   ├── landing/
│   │   │   ├── LandingArtwork.jsx
│   │   │   └── ThemeLabSection.jsx
│   │   ├── ui/                    # Alert, Button, Card, Dialog, Input, Label, Textarea
│   │   ├── CommentSection.jsx
│   │   ├── EditProfileModal.jsx
│   │   ├── GuestOnlyRoute.jsx
│   │   ├── HomeRoute.jsx
│   │   ├── Navbar.jsx
│   │   ├── PageLoader.jsx
│   │   ├── ProfileHeader.jsx
│   │   ├── ProtectedRoute.jsx
│   │   ├── UserAvatar.jsx
│   │   ├── WhisperCard.jsx
│   │   └── WhisperComposer.jsx
│   ├── context/
│   │   ├── authContext.js / AuthContext.jsx
│   │   ├── socketContext.js / SocketContext.jsx
│   │   └── themeContext.js / ThemeContext.jsx
│   ├── hooks/
│   │   ├── useAuth.js
│   │   └── useSocket.js
│   ├── layouts/
│   │   ├── MainLayout.jsx
│   │   └── PublicLayout.jsx
│   ├── lib/
│   │   ├── utils.js               # cn() helper
│   │   └── whisperState.js        # Optimistic like/dislike state reducers
│   ├── pages/
│   │   ├── auth/                  # Login, Register, VerifyEmail, ForgotPassword, ResetPassword
│   │   ├── Friends.jsx
│   │   ├── Landing.css / Landing.jsx
│   │   ├── Messages.jsx
│   │   ├── NotFound.jsx
│   │   ├── Profile.jsx
│   │   ├── Settings.jsx
│   │   ├── Timeline.jsx
│   │   └── WhisperDetail.jsx
│   ├── global.css
│   ├── main.jsx
│   └── router.jsx
├── components.json
├── eslint.config.js
├── index.html
├── jsconfig.json
├── package.json
├── vercel.json                    # SPA fallback rewrites for Vercel
└── vite.config.js
```

---

## Deployment (Vercel)

1. Import the repository in Vercel with **Root Directory** set to `frontend`.
2. Build settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Set Environment Variable:
   - `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`
4. [vercel.json](./vercel.json) automatically rewrites non-file paths to `/index.html` so deep links and page refreshes work across all routes.

---

## Troubleshooting

- **CORS / Socket.IO connection errors in production**: Confirm `CLIENT_URL` on the backend matches your exact Vercel URL (`https://your-app.vercel.app`) with no trailing slash, and `VITE_API_BASE_URL` includes `/api`.
- **Automatic logout / 401 errors**: Expected after changing your password or logging out elsewhere; tokens issued prior to `passwordChangedAt` are rejected by the backend.
- **Alias `@/` not resolving in IDE**: Verify [jsconfig.json](./jsconfig.json) and [vite.config.js](./vite.config.js) both map `@` → `./src`.
