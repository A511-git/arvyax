# ArvyaX — AI-Assisted Journal System

A Node.js + Express backend for immersive nature-session journaling with real-time emotion analysis powered by Google Gemini 1.5 Flash.

---

## Tech Stack

| Layer      | Choice                                          |
|------------|-------------------------------------------------|
| Runtime    | Node.js (ESM)                                   |
| Framework  | Express 5                                       |
| Database   | MongoDB via Mongoose                            |
| LLM        | Google Gemini 1.5 Flash                         |
| LLM Cache  | SimHash + 4-bucket LSH + Hamming distance       |
| Validation | Zod 4                                           |
| Auth       | JWT — access token + httpOnly refresh cookie    |
| Rate limit | express-rate-limit — 10 req / 15 min per IP     |

---

## Project Structure

```
backend/
├── src/
│   ├── api/
│   │   ├── index.js                   # Mounts all feature routers
│   │   └── middlewares/
│   │       ├── auth.js                # UserAuth — JWT guard
│   │       ├── rate-limiter.js        # AnalyzeRateLimiter
│   │       └── index.js
│   ├── config/
│   │   └── index.js                   # All env vars in one place
│   ├── database/
│   │   ├── connection.js
│   │   └── models/
│   │       ├── User.js
│   │       ├── Journal.js
│   │       └── index.js
│   ├── features/
│   │   ├── base/
│   │   │   ├── base-repository.js     # CRUD + paginate
│   │   │   ├── base-service.js        # Delegates to repository
│   │   │   └── base-validator.js      # Zod _parse wrapper
│   │   ├── user/
│   │   │   ├── user-api.js
│   │   │   ├── user-dto.js            # Whitelist: strips password, refreshToken
│   │   │   ├── user-repository.js
│   │   │   ├── user-schema.js
│   │   │   ├── user-service.js
│   │   │   ├── user-validator.js
│   │   │   └── index.js
│   │   └── journal/
│   │       ├── journal-api.js
│   │       ├── journal-dto.js         # from() = full, fromSummary() = no text
│   │       ├── journal-llm.js         # Gemini client + SimHash/LSH cache
│   │       ├── journal-repository.js
│   │       ├── journal-schema.js
│   │       ├── journal-service.js
│   │       ├── journal-validator.js
│   │       └── index.js
│   ├── utils/
│   │   ├── api-response.js
│   │   ├── app-errors.js
│   │   ├── async-handler.js
│   │   ├── error-handler.js
│   │   └── map-mongo-error.js
│   ├── express-app.js
│   └── index.js
├── .env
├── .env.example
├── package.json
└── Dockerfile
```

---

## Getting Started

### 1. Install

```bash
npm install
```

### 2. Environment

```bash
cp .env.example .env
```

```env
PORT=8001

# MongoDB
DB_URI=mongodb+srv://<user>:<pass>@cluster.mongodb.net/<dbname>

# JWT
ACCESS_TOKEN_SECRET=<strong-random-secret>
ACCESS_TOKEN_EXPIRY=60m
REFRESH_TOKEN_SECRET=<strong-random-secret>
REFRESH_TOKEN_EXPIRY=10D

# Google Gemini — https://aistudio.google.com/app/apikey
GEMINI_API_KEY=<your-key>

FRONTEND_URL=http://localhost:3000
```

### 3. Run

```bash
npm run dev     # development — nodemon hot reload
npm start       # production
```

### 4. Docker

```bash
docker-compose up --build
```

---

## API Reference

**Base path:** `/api/v1`

Protected routes require `Authorization: Bearer <accessToken>` header.

### User

| Method | Route                    | Auth | Description                  |
|--------|--------------------------|------|------------------------------|
| POST   | `/user/register`         | —    | Create account               |
| POST   | `/user/login`            | —    | Login, returns access token  |
| GET    | `/user/refresh`          | —    | Refresh access token         |
| GET    | `/user/profile`          | ✓    | Get own profile              |
| PUT    | `/user/profile`          | ✓    | Update profile               |
| PUT    | `/user/profile/password` | ✓    | Change password              |

**Register** `POST /user/register`
```json
{ "fullName": "Arjun", "email": "arjun@example.com", "password": "Secret1234" }
```

**Login** `POST /user/login`
```json
{ "email": "arjun@example.com", "password": "Secret1234" }
```
Response sets `Authorization: Bearer <token>` header and `refreshToken` httpOnly cookie.

---

### Journal

| Method | Route                       | Auth | Rate limit  | Description                               |
|--------|-----------------------------|------|-------------|-------------------------------------------|
| POST   | `/journal`                  | ✓    | —           | Create a journal entry                    |
| GET    | `/journal/:userId`          | ✓    | —           | All entries for a user (text omitted)     |
| POST   | `/journal/analyze`          | ✓    | 10/15 min   | Analyze text with Gemini (cached)         |
| POST   | `/journal/analyze/:entryId` | ✓    | 10/15 min   | Analyze text and save to entry            |
| GET    | `/journal/insights/:userId` | ✓    | —           | Aggregated insights for a user            |

**Create Entry** `POST /journal`
```json
{
  "userId": "abc123",
  "ambience": "forest",
  "text": "I felt calm today after listening to the rain."
}
```

**Analyze** `POST /journal/analyze`
```json
{ "text": "I felt calm today after listening to the rain." }
```
Response:
```json
{
  "statusCode": 200,
  "message": "Analysis complete",
  "data": {
    "emotion": "calm",
    "keywords": ["rain", "nature", "peace", "relaxation"],
    "summary": "User experienced deep relaxation during a nature session.",
    "cached": false
  }
}
```
When a semantically similar text was previously analyzed, `"cached": true` is returned and no Gemini call is made.

**Insights** `GET /journal/insights/:userId`
```json
{
  "statusCode": 200,
  "data": {
    "totalEntries": 8,
    "topEmotion": "calm",
    "mostUsedAmbience": "forest",
    "recentKeywords": ["focus", "nature", "rain", "peace"]
  }
}
```

---

## LLM Cache — SimHash + LSH + Hamming Distance

The analyze endpoint uses a **semantic cache** instead of exact-match (SHA-256). Two texts that mean roughly the same thing share a cache entry — no redundant Gemini calls.

**How it works:**

1. Text is tokenized (lowercase, strip punctuation, split on whitespace).
2. `simhash(tokens)` produces a 64-bit fingerprint where similar texts produce similar hashes.
3. The fingerprint is split into four 16-bit **LSH bands**. Each band is a key into its own bucket Map.
4. On lookup, candidates from any matching bucket are collected, then **Hamming distance ≤ 6** confirms a hit.
5. On store, one shared entry object is pushed into all four buckets so Set-based deduplication works correctly during lookup.

Cost: **O(1)** per band lookup, effectively O(1) overall.

---

## DTO Layer

All Mongoose documents pass through a DTO before leaving the service layer. No raw document ever reaches a route handler.

| DTO          | Method              | Used by                          | Strips          |
|--------------|---------------------|----------------------------------|-----------------|
| `UserDTO`    | `from(doc)`         | All user responses               | `password`, `refreshToken`, `__v` |
| `JournalDTO` | `from(doc)`         | Create, analyze-and-save         | —               |
| `JournalDTO` | `fromSummary(doc)`  | Entry list `GET /:userId`        | `text`          |

---

## Environment Variables

| Variable               | Required | Description                    |
|------------------------|----------|--------------------------------|
| `PORT`                 | ✓        | HTTP server port               |
| `DB_URI`               | ✓        | MongoDB connection string      |
| `ACCESS_TOKEN_SECRET`  | ✓        | JWT signing secret (access)    |
| `ACCESS_TOKEN_EXPIRY`  | ✓        | e.g. `60m`                     |
| `REFRESH_TOKEN_SECRET` | ✓        | JWT signing secret (refresh)   |
| `REFRESH_TOKEN_EXPIRY` | ✓        | e.g. `10D`                     |
| `GEMINI_API_KEY`       | ✓        | Google Gemini API key          |
| `FRONTEND_URL`         | —        | Allowed CORS origin            |