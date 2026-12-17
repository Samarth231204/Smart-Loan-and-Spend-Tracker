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