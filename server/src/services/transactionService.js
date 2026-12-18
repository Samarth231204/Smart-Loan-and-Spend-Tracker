import { parseTransactionsCsv } from './csvParser.js';
import { categoriseTransactions } from './categoriser.js';
import { insertTransactions, listTransactions } from '../db/transactionRepository.js';

export async function importTransactions(csvText) {
  const { valid, invalid } = parseTransactionsCsv(csvText);
  const { rows, stats } = await categoriseTransactions(valid);
  const imported = insertTransactions(rows);
  return { imported, duplicates: valid.length - imported, invalid, categorisedBy: stats };
}

export { listTransactions };