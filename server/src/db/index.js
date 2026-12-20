import { DatabaseSync } from 'node:sqlite';

const dbPath = process.env.NODE_ENV === 'test' ? ':memory:' : process.env.DB_PATH || './data.db';

export const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    date         TEXT    NOT NULL,
    description  TEXT    NOT NULL COLLATE NOCASE,
    amount_paise INTEGER NOT NULL,
    category     TEXT    NOT NULL DEFAULT 'Other',
    created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
    UNIQUE (date, description, amount_paise)
  );
  CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions (date);
`);