# Whisp 🕊️

Whisp is a tiny, cozy microblog where short thoughts, memes, and hot takes float by—no drama, just vibes.

<p align="center">
	<img src="https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB" alt="React" />
	<img src="https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white" alt="Vite" />
	<img src="https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=flat&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
	<img src="https://img.shields.io/badge/React_Router-CA4245?style=flat&logo=react-router&logoColor=white" alt="React Router" />
	<img src="https://img.shields.io/badge/shadcn%2Fui-000000?style=flat" alt="shadcn/ui" />
	<img src="https://img.shields.io/badge/Node.js-339933?style=flat&logo=node.js&logoColor=white" alt="Node.js" />
	<img src="https://img.shields.io/badge/Express-000000?style=flat&logo=express&logoColor=white" alt="Express" />
	<img src="https://img.shields.io/badge/MongoDB-47A248?style=flat&logo=mongodb&logoColor=white" alt="MongoDB" />
	<img src="https://img.shields.io/badge/JWT-000000?style=flat&logo=json-web-token&logoColor=white" alt="JWT" />
	<img src="https://img.shields.io/badge/ESLint-4B32C3?style=flat&logo=eslint&logoColor=white" alt="ESLint" />

</p>

## Features

- Post short, snappy updates ("whispers")
- Explore your timeline and friends’ whispers
- Minimal, fast, and comfy UI with dark mode
- Likes, comments, and replies
- JWT auth with protected routes

## Demo

### 1. Posting a Whisp

![Posting Demo](https://media2.giphy.com/media/v1.Y2lkPTc5MGI3NjExcDZjNmYxd3JycXg3NnlseGlmZjQ1OWFodmFya2Vja3p4Z2podmkxYiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/cFdHXXm5GhJsc/giphy.gif)

### 2. Exploring Whispers

![Exploring Demo](https://media4.giphy.com/media/v1.Y2lkPTc5MGI3NjExc2o5ZHd2OXgweG5tbDBzZXE0N2M4emdxZ3RiZmZwNWdzcXJvM3BxdyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/u2dI2h52gAzNS/giphy.gif)

### 3. Cozy Animations / Theme

![Theme Demo](https://media0.giphy.com/media/v1.Y2lkPTc5MGI3NjExYTB2eXlvOWJrYWF1c21lejlvMzFnczl5djQ5aGFiN3dkd29heDU3NyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/26ufdipQqU2lhNA4g/giphy.gif)

## Quick start

Backend

1. cd backend
2. npm install
3. cp .env.example .env # fill in MONGO_URI and JWT_SECRET
4. npm run dev # http://localhost:5000

Frontend

1. cd frontend
2. npm install
3. npm run dev # http://localhost:5173

Tip: If your API isn’t on localhost:5000, set VITE_API_BASE_URL in frontend `.env`.

## Docs

- Backend API and routes: `backend/README.md`
- Frontend guides: `frontend/README.md`
