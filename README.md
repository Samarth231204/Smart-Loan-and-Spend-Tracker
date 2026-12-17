# Smart Loan & Spend Tracker

A full-stack app to calculate loan EMIs, import bank-statement CSVs, auto-categorise transactions, and view monthly spend by category.

## Features
- [ ] EMI calculator with month-by-month repayment schedule
- [ ] CSV transaction import (invalid rows flagged, not dropped silently)
- [ ] AI categorisation (LLM with rule-based fallback)
- [ ] Monthly spend summary by category

## Tech Stack
| Layer | Choice | Why |
|---|---|---|
| Frontend | React (Vite) | Component model, fast dev server |
| Backend | Node.js + Express | Minimal, middleware-based |
| Database | SQLite (`node:sqlite`, built into Node) | Zero setup, no native dependency |
| Validation | Zod | Declarative schemas, clear error messages |
| Tests | Vitest + Supertest | Native ES module support, Jest-compatible API |
| AI | OpenRouter → `nvidia/nemotron-3.5-lightning` | Fast, low-cost model; 
Rule-based fallback if no key or on failure |

## Project Structure
```
server/
  src/
    routes/       URL → controller mapping
    controllers/  HTTP layer (read request, send response)
    services/     Business logic (pure, unit-testable)
    middleware/   Error handling, validation
    db/           SQLite connection + schema
    utils/        Shared helpers (AppError)
  tests/
client/           React app 
```

## Setup
Requires Node.js 22.5+.
```bash
cd server
cp .env.example .env
npm install
npm run dev      
npm test         
```

## API Endpoints
| Method | Path | Description |
|---|---|---|
| GET | `/api/health` | Health check → `{ "status": "ok" }` |

All errors use one shape:
```json
{ "error": { "message": "Validation failed", "details": [{ "field": "amount", "message": "..." }] } }
```

## Testing
```bash
cd server && npm test
```
| File | Type | What it proves |
|---|---|---|
| `tests/app.test.js` | Integration | Health check, 404 shape, malformed JSON → 400, security headers set |
| `tests/errorHandler.test.js` | Unit | AppError status passthrough, Zod → field-level 400, unknown errors hidden behind 500 |

## Design Decisions
- **Layered architecture** (routes → controllers → services): business logic has no HTTP code, so it is unit-testable in isolation.
- **Centralised error handling:** `AppError` marks safe, client-facing errors; anything else is treated as a bug, logged server-side, and returned as a generic 500 so internals never leak.
- **Express 5:** rejected promises in async handlers are forwarded to the error middleware automatically — no try/catch boilerplate per route.
- **`app.js` / `server.js` split:** tests import the app without binding a port.
- **Security middleware:** Helmet headers, CORS restricted to the client origin, 100 KB JSON body limit, rate limiting on `/api`.