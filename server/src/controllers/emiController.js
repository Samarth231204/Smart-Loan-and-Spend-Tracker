import { getLoanPlan } from '../services/emiService.js';

export function calculateEmi(req, res) {
  const { principal, annualRate, months } = req.validated;
  res.json(getLoanPlan(principal, annualRate, months));
}