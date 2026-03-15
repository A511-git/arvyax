# ArvyaX — AI-Assisted Journal System

A full-stack journaling app for immersive nature sessions (forest, ocean, mountain) with AI-powered emotion analysis via Google Gemini.

---

## Important Note

### Slight change in original backend route

Route - `/api/journal/analyze` has been enhanced to `/journal/analyze/:entryId`

Why 
- Only user selected entries would be analysed to reduce LLM call
- To store in DB for better INSIGHT which original contract neglected

---

## Monorepo Structure

```
arvyax/
├── backend/
├── frontend/
└── docker-compose.yml
```

---

## Tech Stack

| Layer       | Choice                                        |
|-------------|-----------------------------------------------|
| Backend     | Node.js (ESM) + Express 5                     |
| Frontend    | Next.js 14 (App Router) (AI Gen. under guidance)                      |
| Database    | MongoDB via Mongoose                          |
| LLM         | Google Gemini 1.5 Flash                       |
| LLM Cache   | SimHash + 4-bucket LSH + Hamming distance     |
| Validation  | Zod 4                                         |
| Auth        | JWT — access token + httpOnly refresh cookie  |
| HTTP Client | Axios with silent token refresh interceptor   |
| Styling     | Tailwind CSS 3                                |
| Rate Limit  | express-rate-limit — 10 req / 15 min per IP   |

---

## Quick Start

### Prerequisites

- Node.js 20+
- MongoDB (Atlas or local)
- Google Gemini API key — https://aistudio.google.com/app/apikey

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

Runs on http://localhost:8001

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

Runs on http://localhost:3000

### Docker (both together)

```bash
docker-compose up --build
```

---

## Environment Variables

### backend/.env

| Variable               | Required | Description                        |
|------------------------|----------|------------------------------------|
| PORT                   | yes      | HTTP port — default 8001           |
| DB_URI                 | yes      | MongoDB connection string          |
| ACCESS_TOKEN_SECRET    | yes      | JWT signing secret (access token)  |
| ACCESS_TOKEN_EXPIRY    | yes      | e.g. 60m                           |
| REFRESH_TOKEN_SECRET   | yes      | JWT signing secret (refresh token) |
| REFRESH_TOKEN_EXPIRY   | yes      | e.g. 10D                           |
| GEMINI_API_KEY         | yes      | Google Gemini API key              |
| FRONTEND_URL           | no       | Allowed CORS origin                |

### frontend/.env.local

| Variable              | Required | Description      |
|-----------------------|----------|------------------|
| NEXT_PUBLIC_API_URL   | yes      | Backend base URL |

---

## API Reference

Base path: /api/v1
Protected routes require: Authorization: Bearer token

### User Routes

| Method | Route                    | Auth | Description          |
|--------|--------------------------|------|----------------------|
| POST   | /user/register           | no   | Create account       |
| POST   | /user/login              | no   | Login, returns token |
| GET    | /user/refresh            | no   | Refresh access token |
| GET    | /user/profile            | yes  | Get own profile      |
| PUT    | /user/profile            | yes  | Update profile       |
| PUT    | /user/profile/password   | yes  | Change password      |

### Journal Routes

| Method | Route                       | Auth | Rate Limit  | Description                  |
|--------|-----------------------------|------|-------------|------------------------------|
| POST   | /journal                    | yes  | none        | Create a journal entry       |
| GET    | /journal/:userId            | yes  | none        | Get all entries for a user   |
| POST   | /journal/analyze/:entryId   | yes  | 10/15 min   | Analyze entry and save to DB |
| GET    | /journal/insights/:userId   | yes  | none        | Aggregated insights          |

---

## Features

- Journal entries tagged by ambience: forest, ocean, mountain
- LLM emotion analysis — Gemini extracts emotion, keywords, and summary, persisted to DB
- Semantic cache — SimHash + LSH + Hamming distance reuses results for similar texts
- Insights — top emotion, most used ambience, recent keywords across all entries
- Silent token refresh — Axios interceptor renews expired tokens automatically
- DTO protection — passwords and refresh tokens never leave the service layer

---

## Project Structure

```
backend/src/
├── api/                   router entry + middlewares
├── config/                env vars
├── database/              mongoose connection + models
├── features/
│   ├── base/              BaseRepository, BaseService, BaseValidator
│   ├── user/              auth feature
│   └── journal/           journal + LLM feature
└── utils/                 ApiResponse, AppErrors, AsyncHandler

frontend/src/
├── app/                   Next.js App Router pages
├── features/              user-service, journal-service
├── utils/                 axios instance + interceptors
└── config/                API URL
```

---

## Architecture Decisions

See ./ARCHITECTURE.md for:

1. How to scale to 100k users
2. How to reduce LLM cost
3. How the semantic cache works
4. How sensitive journal data is protected