# Smart Loan & Spend Tracker

A full-stack app to calculate loan EMIs, import bank-statement CSVs, auto-categorise transactions, and view monthly spend by category.

## Features
- [x] EMI calculator API (`POST /api/emi`) with month-by-month repayment schedule
- [x] CSV transaction import into SQLite — invalid rows flagged with line number + reason; duplicates skipped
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
| POST | `/api/emi` | Calculate EMI, totals and repayment schedule |
| POST | `/api/transactions/upload` | Upload a bank-statement CSV (multipart field `file`) |
| GET | `/api/transactions` | List stored transactions (newest first) |

All errors use one shape:
```json
{ "error": { "message": "Validation failed", "details": [{ "field": "amount", "message": "..." }] } }
```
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
### `POST /api/transactions/upload`
Multipart form, field `file`, `.csv`, max 1 MB. Required columns: `date, description, amount` (header case/spacing ignored).

| Column | Accepted |
|---|---|
| `date` | `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY` (must be a real date) |
| `description` | non-empty, ≤ 200 chars |
| `amount` | number; **negative = spend, positive = income**; commas/₹ allowed; not zero |

Response `201`:
```json
{ "imported": 10, "duplicates": 0, "invalid": [{ "line": 12, "reason": "Invalid date \"2026-02-30\" (use YYYY-MM-DD or DD/MM/YYYY)" }] }
```

**Sample data**
- `sample-data/statement.csv` — 15 rows, incl. 5 deliberately invalid (to demo row flagging)
- `sample-data/statement-1000.csv` — 1,000 realistic rows, generated reproducibly with `npm run sample` (seeded)

Try it: `curl -F "file=@sample-data/statement-1000.csv" localhost:4000/api/transactions/upload`

**Volume:** a 1,000-row statement (~40 KB) imports in ~80 ms because all inserts run in a single transaction with a prepared statement.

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
| `tests/csvParser.test.js` | Unit | ISO + DD/MM dates, paise conversion, header/BOM tolerance, 6 invalid-row cases with line numbers, partial success, in-file duplicates, missing columns, malformed CSV, empty file |
| `tests/transactionRoutes.test.js` | Integration | Upload → import + list, re-upload is idempotent, non-CSV / no file → 400, >1 MB → 413, 1,000-row import in one request |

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
- **Partial success on import:** valid rows are stored; invalid rows are returned with line number and reason rather than failing the whole file.
- **SQLite via `node:sqlite`:** serverless single-file DB, zero setup, handles far more than our volume. Tests use `:memory:` for isolation.
- **Prepared statements everywhere:** user input is never concatenated into SQL (prevents SQL injection).
- **Atomic, fast imports:** all rows are inserted in one transaction (`BEGIN`/`COMMIT`/`ROLLBACK`) — never a half-imported file, and one disk write instead of one per row.
- **Duplicates enforced by the DB:** `UNIQUE(date, description, amount_paise)` + `INSERT OR IGNORE` makes re-uploading safe. Trade-off: two genuinely identical transactions on the same day are stored once.
- **Uploads held in memory, capped at 1 MB:** no temp files on disk; size limit prevents memory exhaustion (~25k rows of headroom).
- **Repository pattern:** all SQL lives in `db/transactionRepository.js`.
- **Reproducible sample data:** seeded generator, so demo numbers are identical on every run.

## Future Improvements
- Support separate debit/credit columns used by some banks
- Use bank transaction IDs for de-duplication instead of date+description+amount