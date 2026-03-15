# ARCHITECTURE.md — ArvyaX Journal System

---

## 1. How Would You Scale This to 100k Users?

### Horizontal scaling

The server is stateless — JWT auth, no in-process session. Any pod can serve any
request. Run N instances behind a load balancer (NGINX or AWS ALB).


### Database

Use Sharding, proper compound indexes, maintain relaible connection pool and add read replicas.

### Cache

Currently SimHash cache lives in memory prone to loss at server outage.

At production : Store it in Database be it in Redis or other DB.

---

## 2. How Would You Reduce LLM Cost?

a) Caching — ***ALREADY IMPLEMENTED***. SimHash means similar texts share a
   cache entry. Cost for near-duplicates is zero.

b) User-initiated analysis only - ***ALREADY IMPLEMENTED***.  POST /journal never calls Gemini. Analysis only
   happens when the user explicitly clicks Analyze.

c) Rate limiting. ***ALREADY IMPLEMENTED***. AnalyzeRateLimiter — 10 requests per 15 minutes per IP.

d) Deferred batch processing.

---

## 3. How Would You Cache Repeated Analysis?

### Current — SimHash + 4-bucket LSH + Hamming distance (in-process)

Why not SHA-256?
SHA-256 only hits on identical strings. "I felt calm" and "Feeling calm today"
produce completely different hashes — always a miss.

Why SimHash?
SimHash generates a 64-bit fingerprint where semantically similar texts produce
fingerprints with few differing bits. Hamming distance correlates with dissimilarity.

Hamming threshold = 6: out of 64 bits, at most 6 may differ (~90% similarity).

### Production upgrade — Redis


| Property       | In-process Maps   | Redis                      |
|----------------|-------------------|----------------------------|
| Persistence    | Lost on restart   | Survives restarts          |
| Multi-instance | Per-pod only      | Shared across all pods     |
| TTL            | Manual            | Built-in setEx             |

### DB-level cache

When analyzeAndSaveEntry is called, emotion, keywords, summary are persisted on
the Journal document (isAnalyzed: true). Insights queries read from MongoDB —
zero LLM calls after first analysis.

---

## 4. How Would You Protect Sensitive Journal Data?

- DTO whitelist (***ALREADY IMPLEMENTED***) -
UserDTO and JournalDTO are explicit field whitelists. Any new field added to a
Mongoose schema is invisible to the API until consciously added to the DTO.

- Authentication

- Database-level protection in models -
password and refreshToken on UserSchema are select: false — Mongoose never
includes them unless .select("+field") is explicitly called. Only
user-repository.js does this, only for auth operations.

