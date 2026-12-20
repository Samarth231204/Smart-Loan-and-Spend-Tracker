import { AppError } from '../utils/AppError.js';
import { importTransactions, listTransactions, getMonthlySummary } from '../services/transactionService.js';

export async function uploadTransactions(req, res) {
  if (!req.file) throw new AppError('No file uploaded (expected form field "file")', 400);
  const result = await importTransactions(req.file.buffer.toString('utf8'));
  res.status(201).json(result);
}

export function getTransactions(req, res) {
  res.json(listTransactions(req.validated));
}

export function getSummary(req, res) {
  res.json(getMonthlySummary(req.validated.month));
}

//turn the bytes to text and calls the service csv parser