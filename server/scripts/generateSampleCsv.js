import { writeFileSync, mkdirSync } from 'node:fs';

const TOTAL_ROWS = 1000;
const YEAR = 2026;

let seed = 42;
const random = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const between = (min, max) => (min + random() * (max - min)).toFixed(2);
const pick = (list) => list[Math.floor(random() * list.length)];
const pad = (n) => String(n).padStart(2, '0');

const MONTHLY = [
  [1, 'Salary credit', 85000],
  [1, 'House rent', -22000],
  [3, 'Home loan EMI', -12500],
  [5, 'Car loan EMI', -8200],
  [15, 'Netflix subscription', -649],
];

const DAILY = [
  ['Swiggy order', 150, 900], ['Zomato dinner', 200, 1500], ['Big Bazaar groceries', 500, 3500],
  ['Amazon purchase', 300, 6000], ['Flipkart order', 250, 5000], ['Myntra fashion', 800, 4000],
  ['Uber trip', 80, 600], ['Ola ride', 90, 500], ['IndiGo flight', 3500, 12000],
  ['IRCTC train ticket', 400, 2500], ['Electricity bill', 900, 2500], ['ATM withdrawal', 500, 5000],
];

const rows = [];
for (let m = 1; m <= 12; m++) {
  for (const [day, desc, amount] of MONTHLY) rows.push([`${YEAR}-${pad(m)}-${pad(day)}`, desc, amount.toFixed(2)]);
}
while (rows.length < TOTAL_ROWS) {
  const [desc, min, max] = pick(DAILY);
  const date = `${YEAR}-${pad(1 + Math.floor(random() * 12))}-${pad(1 + Math.floor(random() * 28))}`;
  rows.push([date, desc, `-${between(min, max)}`]);
}
rows.sort((a, b) => a[0].localeCompare(b[0]));

const outDir = new URL('../../sample-data/', import.meta.url);
mkdirSync(outDir, { recursive: true });
writeFileSync(new URL('statement-1000.csv', outDir), ['date,description,amount', ...rows.map((r) => r.join(','))].join('\n') + '\n');
console.log(`Wrote ${rows.length} rows to sample-data/statement-1000.csv`);