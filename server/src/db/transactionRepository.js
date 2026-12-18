import { db } from './index.js';

const insertStmt = db.prepare(
  'INSERT OR IGNORE INTO transactions (date, description, amount_paise, category) VALUES (?, ?, ?, ?)',
);
const listStmt = db.prepare(
  'SELECT id, date, description, amount_paise / 100.0 AS amount, category FROM transactions ORDER BY date DESC, id DESC',
);

export function insertTransactions(rows) {
  let inserted = 0;
  db.exec('BEGIN');
  try {
    for (const r of rows) inserted += insertStmt.run(r.date, r.description, r.amountPaise, r.category ?? 'Other').changes;
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
  return inserted;
}

export const listTransactions = () => listStmt.all();