# Whisp

Because what the internet really needed was another social app—except this one refuses to show you strangers, ragebait, or a 4-paragraph LinkedIn lesson about synergy.

Whisp is a tiny, friend-only microblog and live chat room for the ~5 people you actually text back. No algorithm. No "For You" tab. Just short thoughts, dumb memes, and real-time DMs dressed up in Neo-Brutalist ink.

<p align="center">
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Vite_7-646CFF?style=flat&logo=vite&logoColor=white" alt="Vite 7" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_4-38B2AC?style=flat&logo=tailwind-css&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/GSAP-88CE02?style=flat&logo=greensock&logoColor=black" alt="GSAP" />
  <img src="https://img.shields.io/badge/Express_5-000000?style=flat&logo=express&logoColor=white" alt="Express 5" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Socket.IO-010101?style=flat&logo=socket.io&logoColor=white" alt="Socket.IO" />
</p>

## What It Actually Does

- **Invite-only circle**: If you’re not friends, you don’t see their whispers. Shocking concept, we know.
- **Zero engagement bait**: 280-character whispers, upvote/downvote points, and nested replies without an AI curator deciding your mood.
- **Instant DMs & typing dots**: Real-time chat, read receipts, online indicators, and live notifications over Socket.IO.
- **Two personalities**: Loud, candy-colored Neo-Brutalist daylight paper or cozy midnight dark mode.

## How to Waste Time Here

### 1. Drop a midnight hot take nobody asked for

![Posting Demo](https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExcDZjNmYxd3JycXg3NnlseGlmZjQ1OWFodmFya2Vja3p4Z2podmkxYiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/cFdHXXm5GhJsc/giphy.gif)

### 2. Check if anyone is actually awake

![Exploring Demo](https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExc2o5ZHd2OXgweG5tbDBzZXE0N2M4emdxZ3RiZmZwNWdzcXJvM3BxdyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/u2dI2h52gAzNS/giphy.gif)

### 3. Flip dark mode at 2 AM to save your retinas

![Theme Demo](https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExYTB2eXlvOWJrYWF1c21lejlvMzFnczl5djQ5aGFiN3dkd29heDU3NyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/26ufdipQqU2lhNA4g/giphy.gif)

### 4. Actual proof this isn’t just three GIFs in a trench coat

![Whisp Feed Screenshot](feed.png)

## Quick Start

```bash
# 1. Start the backend (http://localhost:5000)
cd backend
npm install
cp .env.example .env   # add MONGO_URI, JWT_SECRET, email config
npm run dev

# 2. Start the frontend (http://localhost:5173)
cd ../frontend
npm install
npm run dev
```

*(If your API doesn’t live on `localhost:5000`, set `VITE_API_BASE_URL` in `frontend/.env`.)*

## The Serious Docs

- **Frontend architecture, routes, design tokens & Vercel setup**: [`frontend/README.md`](./frontend/README.md)
- **Backend API endpoints, Socket.IO events, security & Render setup**: [`backend/README.md`](./backend/README.md)
