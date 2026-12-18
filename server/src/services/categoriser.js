import { categoriseWithLlm } from './llmCategoriser.js';
import { categoriseByRules } from './ruleCategoriser.js';

export async function categoriseTransactions(rows) {
  const uniqueDescriptions = [...new Set(rows.map((r) => r.description))];
  const aiCategories = await categoriseWithLlm(uniqueDescriptions);

  const stats = { ai: 0, rules: 0 };
  const categorised = rows.map((row) => {
    const aiCategory = aiCategories.get(row.description);
    stats[aiCategory ? 'ai' : 'rules'] += 1;
    return { ...row, category: aiCategory ?? categoriseByRules(row.description) };
  });
  return { rows: categorised, stats };
}