import { AppError } from '../utils/AppError.js';

const toPaise = (rupees) => Math.round(rupees * 100);
const toRupees = (paise) => paise / 100;
const monthlyRate = (annualRate) => annualRate / 12 / 100;

function assertValidInputs(principal, annualRate, months) {
  if (!Number.isFinite(principal) || principal <= 0) throw new AppError('Loan amount must be a positive number');
  if (!Number.isFinite(annualRate) || annualRate < 0) throw new AppError('Interest rate cannot be negative');
  if (!Number.isInteger(months) || months <= 0) throw new AppError('Tenure must be a whole number of months');
}


export function calculateEmi(principal, annualRate, months) {
  assertValidInputs(principal, annualRate, months);
  const r = monthlyRate(annualRate);
  if (r === 0) return toRupees(toPaise(principal / months));

  const growth = (1 + r) ** months;
  return toRupees(toPaise((principal * r * growth) / (growth - 1)));
}


export function buildSchedule(principal, annualRate, months) {
  const emi = toPaise(calculateEmi(principal, annualRate, months));
  const r = monthlyRate(annualRate);
  let balance = toPaise(principal);
  const schedule = [];

  for (let month = 1; month <= months; month++) {
    const interest = Math.round(balance * r);
    const principalPaid = month === months ? balance : Math.min(emi - interest, balance);
    balance -= principalPaid;

    schedule.push({
      month,
      emi: toRupees(principalPaid + interest),
      principal: toRupees(principalPaid),
      interest: toRupees(interest),
      balance: toRupees(balance),
    });
  }
  return schedule;
}

export function getLoanPlan(principal, annualRate, months) {
  const schedule = buildSchedule(principal, annualRate, months);
  const totalPaise = schedule.reduce((sum, row) => sum + toPaise(row.emi), 0);

  return {
    emi: calculateEmi(principal, annualRate, months),
    totalPayment: toRupees(totalPaise),
    totalInterest: toRupees(totalPaise - toPaise(principal)),
    schedule,
  };
}