# Smart Loan & Spend Tracker

A full-stack app to calculate loan EMIs, import bank-statement CSVs, auto-categorise transactions, and view monthly spend by category.

## Features
- [x] EMI calculator API (`POST /api/emi`) with month-by-month repayment schedule
- [ ] CSV transaction import (invalid rows flagged, not dropped silently)
- [ ] AI categorisation (LLM with rule-based fallback)
- [ ] Monthly spend summary by category

## EMI Formula
Reducing-balance method:

EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)

| Symbol | Meaning |
|---|---|
| P | Loan amount (principal) |
| r | Monthly interest rate = annual rate ÷ 12 ÷ 100 |
| n | Tenure in months |

Each month: **interest = remaining balance × r**, **principal = EMI − interest**, **balance −= principal**.

**Example:** ₹1,00,000 at 10% for 12 months → EMI ₹8,791.59, total interest ₹5,499.05.

**Edge cases handled**
- **0% interest:** formula becomes 0/0, so EMI = P / n.
- **Floating-point drift:** all money maths uses integer paise; converted to rupees only for output.
- **Rounding leftovers:** the final instalment pays the exact remaining balance, so the schedule always ends at ₹0.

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
| POST | `/api/emi` | Calculate EMI, totals and repayment schedule |
### `POST /api/emi`
Request:
```json
{ "principal": 100000, "annualRate": 10, "months": 12 }
```
| Field | Rule |
|---|---|
| `principal` | number, ₹1,000 – ₹10 crore |
| `annualRate` | number, 0 – 50 (%) |
| `months` | integer, 1 – 600 |

Response:
```json
{
  "emi": 8791.59, "totalPayment": 105499.05, "totalInterest": 5499.05,
  "schedule": [{ "month": 1, "emi": 8791.59, "principal": 7958.26, "interest": 833.33, "balance": 92041.74 }, "..."]
}
```

## Testing
```bash
cd server && npm test
```
| File | Type | What it proves |
|---|---|---|
| `tests/app.test.js` | Integration | Health check, 404 shape, malformed JSON → 400, security headers set |
| `tests/errorHandler.test.js` | Unit | AppError status passthrough, Zod → field-level 400, unknown errors hidden behind 500 |
| `tests/emiService.test.js` | Unit | Known EMI value, 0% interest, 1-month tenure, 6 invalid inputs, schedule ends at 0, principal sums exactly to loan (240-month loan), rounding absorbed by last instalment, interest/principal trend, totals |
| `tests/emiRoutes.test.js` | Integration | Valid request → full plan, 0% via API, missing/string/out-of-range/fractional fields → 400 with field name, unknown fields and empty body rejected |

## Design Decisions
- **Layered architecture** (routes → controllers → services): business logic has no HTTP code, so it is unit-testable in isolation.
- **Centralised error handling:** `AppError` marks safe, client-facing errors; anything else is treated as a bug, logged server-side, and returned as a generic 500 so internals never leak.
- **Express 5:** rejected promises in async handlers are forwarded to the error middleware automatically — no try/catch boilerplate per route.
- **`app.js` / `server.js` split:** tests import the app without binding a port.
- **Security middleware:** Helmet headers, CORS restricted to the client origin, 100 KB JSON body limit, rate limiting on `/api`.
- **Money in integer paise:** avoids JavaScript floating-point errors in long schedules; tests verify a 240-month loan's principal sums exactly to the amount borrowed.
- **Test-driven EMI service:** tests were written first (see commit history), then the implementation.
- **Reusable `validate(schema, source)` middleware:** Zod schemas are the request contract; controllers only read `req.validated`, never raw input.
- **Strict schemas with realistic bounds:** unknown fields rejected (allow-listing); upper limits on amount and tenure also prevent abuse (e.g. a billion-month loop).
- **`POST` for EMI calculation:** no data is modified, but a JSON body keeps numbers typed, whereas query strings arrive as text.