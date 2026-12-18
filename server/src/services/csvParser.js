import { parse } from 'csv-parse/sync';
import { AppError } from '../utils/AppError.js';

const REQUIRED_COLUMNS = ['date', 'description', 'amount'];

function toIsoDate(value) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/) ?? value.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  if (!match) return null;
  const [y, m, d] = match[1].length === 4 ? [match[1], match[2], match[3]] : [match[3], match[2], match[1]];
  const date = new Date(`${y}-${m}-${d}T00:00:00Z`);
  return date.getUTCMonth() + 1 === Number(m) && date.getUTCDate() === Number(d) ? `${y}-${m}-${d}` : null;
}

function validateRow({ date, description, amount }) {
  const isoDate = toIsoDate(date ?? '');
  if (!isoDate) return { reason: `Invalid date "${date}" (use YYYY-MM-DD or DD/MM/YYYY)` };
  if (!description) return { reason: 'Description is empty' };
  if (description.length > 200) return { reason: 'Description is longer than 200 characters' };
  const value = Number(String(amount ?? '').replace(/[,₹\s]/g, ''));
  if (!amount || !Number.isFinite(value)) return { reason: `Amount "${amount}" is not a number` };
  if (value === 0) return { reason: 'Amount cannot be zero' };
  return { row: { date: isoDate, description, amountPaise: Math.round(value * 100) } };
}

export function parseTransactionsCsv(text) {
  let records;
  try {
    records = parse(text, {
      columns: (header) => header.map((h) => h.trim().toLowerCase()),
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
    });
  } catch (err) {
    throw new AppError(`Could not read CSV: ${err.message}`, 400);
  }

  const headers = Object.keys(records[0] ?? {});
  if (records.length && !REQUIRED_COLUMNS.every((c) => headers.includes(c))) {
    throw new AppError(`CSV must have columns: ${REQUIRED_COLUMNS.join(', ')}`, 400);
  }

  const valid = [];
  const invalid = [];
  const seen = new Set();

  records.forEach((record, i) => {
    const line = i + 2; 
    const { row, reason } = validateRow(record);
    if (reason) return invalid.push({ line, reason });

    const key = `${row.date}|${row.description}|${row.amountPaise}`;
    if (seen.has(key)) return invalid.push({ line, reason: 'Duplicate of an earlier row in this file' });
    seen.add(key);
    valid.push(row);
  });

  return { valid, invalid };
}