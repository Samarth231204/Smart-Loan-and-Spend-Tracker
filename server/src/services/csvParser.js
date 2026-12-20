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


function toPaise(raw) {
  const text = String(raw ?? '').replace(/[,₹\s]/g, '');
  const accounting = text.match(/^\((\d+(?:\.\d+)?)\)$/);
  const plain = accounting ? `-${accounting[1]}` : text;
  if (!/^[+-]?\d+(\.\d+)?$/.test(plain)) return { reason: `Amount "${raw ?? ''}" is not a number` };
  if (!/^[+-]?\d+(\.\d{1,2})?$/.test(plain)) return { reason: `Amount "${raw}" has more than 2 decimal places` };
  const paise = Math.round(Number(plain) * 100);
  if (paise === 0) return { reason: 'Amount cannot be zero' };
  return { paise };
}

function validateRow({ date, description = '', amount }) {
  const isoDate = toIsoDate(date ?? '');
  if (!isoDate) return { reason: `Invalid date "${date ?? ''}" (use YYYY-MM-DD or DD/MM/YYYY)` };
  const text = description.replace(/\s+/g, ' ');
  if (!text) return { reason: 'Description is empty' };
  if (text.length > 200) return { reason: 'Description is longer than 200 characters' };
  const { paise, reason } = toPaise(amount);
  if (reason) return { reason };
  return { row: { date: isoDate, description: text, amountPaise: paise } };
}

export function parseTransactionsCsv(text) {
  let headers = [];
  let records;
  try {
    records = parse(text, {
      columns: (header) => (headers = header.map((h) => h.trim().toLowerCase())),
      skip_empty_lines: true,
      trim: true,
      bom: true,
      relax_column_count: true,
      info: true,
    });
  } catch (err) {
    throw new AppError(`Could not read CSV: ${err.message}`, 400);
  }

  if (!REQUIRED_COLUMNS.every((c) => headers.includes(c))) {
    throw new AppError(`CSV must have columns: ${REQUIRED_COLUMNS.join(', ')}`, 400);
  }
  if (records.length === 0) throw new AppError('CSV has no transaction rows', 400);

  const valid = [];
  const invalid = [];
  const seen = new Set();

  records.forEach(({ record, info }) => {
    const line = info.lines; 
    const { row, reason } = validateRow(record);
    if (reason) return invalid.push({ line, reason });

    const key = `${row.date}|${row.description.toLowerCase()}|${row.amountPaise}`;
    if (seen.has(key)) return invalid.push({ line, reason: 'Duplicate of an earlier row in this file' });
    seen.add(key);
    valid.push(row);
  });

  return { valid, invalid };
}

//turns raw data to javascript objects