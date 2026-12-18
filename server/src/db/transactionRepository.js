import { db } from './index.js';

const MONTH_FILTER = '(:month IS NULL OR substr(date, 1, 7) = :month)';

const insertStmt = db.prepare(
  'INSERT OR IGNORE INTO transactions (date, description, amount_paise, category) VALUES (?, ?, ?, ?)',
);
const countStmt = db.prepare(`SELECT COUNT(*) AS total FROM transactions WHERE ${MONTH_FILTER}`);
const pageStmt = db.prepare(`
  SELECT id, date, description, amount_paise / 100.0 AS amount, category
  FROM transactions
  WHERE ${MONTH_FILTER}
  ORDER BY date DESC, id DESC
  LIMIT :limit OFFSET :offset
`);
const spendStmt = db.prepare(`
  SELECT substr(date, 1, 7) AS month, category, -SUM(amount_paise) AS spentPaise, COUNT(*) AS count
  FROM transactions
  WHERE amount_paise < 0 AND ${MONTH_FILTER}
  GROUP BY month, category
  ORDER BY month DESC, spentPaise DESC
`);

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

export function findTransactions({ month = null, limit, offset }) {
  return {
    rows: pageStmt.all({ month, limit, offset }),
    total: countStmt.get({ month }).total,
  };
}

export const spendByMonthAndCategory = (month = null) => spendStmt.all({ month });