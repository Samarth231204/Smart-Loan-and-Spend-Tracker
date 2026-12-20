import { parseTransactionsCsv } from './csvParser.js';
import { categoriseTransactions } from './categoriser.js';
import { insertTransactions, findTransactions, spendByMonthAndCategory } from '../db/transactionRepository.js';

export async function importTransactions(csvText) {
  const { valid, invalid } = parseTransactionsCsv(csvText);
  const { rows, stats } = await categoriseTransactions(valid);
  const imported = insertTransactions(rows);
  return { imported, duplicates: valid.length - imported, invalid, categorisedBy: stats };
}

export function listTransactions({ month, page, limit }) {
  const { rows, total } = findTransactions({ month, limit, offset: (page - 1) * limit });
  return { data: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export function getMonthlySummary(month) {
  const months = new Map();
  for (const row of spendByMonthAndCategory(month)) {
    if (!months.has(row.month)) months.set(row.month, { month: row.month, totalPaise: 0, categories: [] });
    const entry = months.get(row.month);
    entry.totalPaise += row.spentPaise;
    entry.categories.push({ category: row.category, amount: row.spentPaise / 100, count: row.count });
  }
  return [...months.values()].map(({ month: m, totalPaise, categories }) => ({ month: m, total: totalPaise / 100, categories }));
}

//categorisation, and maager between parse and insert, shapes the result to month, page, and monthly summary