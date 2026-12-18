import { parseTransactionsCsv } from './csvParser.js';
import { insertTransactions, listTransactions } from '../db/transactionRepository.js';

export function importTransactions(csvText) {
  const { valid, invalid } = parseTransactionsCsv(csvText);
  const imported = insertTransactions(valid);
  return { imported, duplicates: valid.length - imported, invalid };
}

export { listTransactions };