# System Overview
---

## Flow
```
Browser (Next.js 14)
        │
        │  Axios + silent token refresh interceptor
        ▼
  Express API  /api/v1
  ┌────────────────────────────────────────────────────┐
  │  CORS  ·  cookieParser  ·  express.json            │
  │                                                    │
  │  /user              /journal                       │
  │   │                  │                             │
  │   ▼                  ▼                             │
  │  UserAuth           UserAuth + AnalyzeRateLimiter  │
  │   │                  │                             │
  │   ▼                  ▼                             │
  │  Validator          Validator  (Zod, via Base)     │
  │   │                  │                             │
  │   ▼                  ▼                             │
  │  Service            Service   (DTO applied here)   │
  │   │                  │  └─── LLM (Gemini)          │
  │   │                  │       SimHash + LSH Cache   │
  │   ▼                  ▼                             │
  │  Repository         Repository  (super.* only)     │
  │   │                  │                             │
  │   └──────┬───────────┘                             │
  │          ▼                                         │
  │       MongoDB (Mongoose)                           │
  └────────────────────────────────────────────────────┘
```

---

## Feature Module Pattern

Every feature follows the same layered structure. Adding a new feature means copying the pattern — no framework changes.

```
feature/
├── feature-schema.js      Zod shapes — single source of truth for all input types
├── feature-validator.js   extends BaseValidator  — _parse wrapper per operation
├── feature-repository.js  extends BaseRepository — DB via super.*, no raw model access
├── feature-dto.js         Static whitelist class — shapes what leaves the service layer
├── feature-service.js     extends BaseService    — business logic, DTO applied on return
├── feature-api.js         Express Router         — validate → service → ApiResponse
└── index.js               barrel export
```

Rules enforced across all modules:
- Business logic never touches req / res
- Validation always runs before any DB call — fail fast
- All DB errors normalised through MapMongoError — no raw Mongoose errors leak
- DTOs applied at the service boundary — route handlers receive clean plain objects only
- super.* called in repository before any custom query — base error handling is always present

---

## Validation Design

Login schema only checks that password is a non-empty string.
Strength rules (uppercase, lowercase, number) apply to register and newPassword only.
This prevents Zod from rejecting valid existing passwords at login time — bcrypt
handles actual verification.

```
register    → full strength check
login       → z.string().min(1) only
updatePassword → oldPassword: min(1), newPassword: full strength check
```

---

## Error Response Shape

```json
{
  "success": false,
  "error": {
    "name": "VALIDATION_ERROR",
    "message": "Invalid data",
    "errors": {
      "password": [
        "Must contain at least one uppercase letter"
      ]
    }
  }
}
```

`errors` is only present when field-level validation fails.
`message` is always a string — the AppError description, not the Zod fieldErrors object.
The base AppError class sets `this.description` so the error handler can read it
without falling back to "Internal Server Error".

---

## DTO Layer

All Mongoose documents pass through a DTO before leaving the service layer.

| DTO          | Method         | Used by                          | Strips                          |
|--------------|----------------|----------------------------------|---------------------------------|
| UserDTO      | from(doc)      | All user responses               | password, refreshToken, __v     |
| JournalDTO   | from(doc)      | Create, analyze-and-save         | nothing — full shape            |
| JournalDTO   | fromMany(docs) | GET /:userId entry list          | nothing — full shape with text  |

---


## Data Models

### User

```
_id           ObjectId
email         String   unique, indexed, lowercase
password      String   select: false
fullName      String
status        "ACTIVE" | "INACTIVE"
refreshToken  String   select: false
lastLogin     Date
createdAt     Date
updatedAt     Date
```

### Journal

```
_id          ObjectId
userId       String   indexed
ambience     "forest" | "ocean" | "mountain"
text         String   max 5000 chars
emotion      String | null    populated after analysis
keywords     String[]         populated after analysis
summary      String | null    populated after analysis
isAnalyzed   Boolean  indexed, default false
createdAt    Date
updatedAt    Date
```

### Indexes

```js
{ userId: 1, createdAt: -1 }    // getEntriesByUserId
{ userId: 1, isAnalyzed: 1 }    // getInsights filtered query
```

---

## Docker

Multi-stage frontend build (deps → builder → runner) uses Next.js standalone
output to produce a minimal image. Global docker-compose.yml at the repo root
orchestrates mongo, backend, and frontend on a shared bridge network.

```
arvyax/
├── docker-compose.yml     starts all three services
├── backend/Dockerfile     node:20-alpine, non-root user
└── frontend/Dockerfile    three-stage build, standalone output
```