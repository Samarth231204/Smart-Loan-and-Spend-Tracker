import { useState } from 'react';
import { calculateEmi } from '../api/client.js';
import { formatINR } from '../utils/format.js';

const INITIAL = { principal: '500000', annualRate: '9.5', months: '60' };

export default function EmiCalculator() {
  const [form, setForm] = useState(INITIAL);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const input = Object.fromEntries(Object.entries(form).map(([key, value]) => [key, Number(value)]));
      setResult(await calculateEmi(input));
    } catch (err) {
      setResult(null);
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  const fieldError = (name) => error?.details?.find((d) => d.field === name)?.message;

  return (
    <section className="card">
      <h2>EMI Calculator</h2>
      <form onSubmit={handleSubmit} className="form-row">
        <Field label="Loan amount (₹)" name="principal" value={form.principal} onChange={handleChange} error={fieldError('principal')} />
        <Field label="Interest rate (% p.a.)" name="annualRate" value={form.annualRate} onChange={handleChange} error={fieldError('annualRate')} step="0.01" />
        <Field label="Tenure (months)" name="months" value={form.months} onChange={handleChange} error={fieldError('months')} />
        <button type="submit" disabled={loading}>{loading ? 'Calculating…' : 'Calculate'}</button>
      </form>

      {error && !error.details?.length && <p className="error" role="alert">{error.message}</p>}

      {result && (
        <>
          <div className="stats">
            <Stat label="Monthly EMI" value={formatINR(result.emi)} />
            <Stat label="Total interest" value={formatINR(result.totalInterest)} />
            <Stat label="Total payment" value={formatINR(result.totalPayment)} />
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Month</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Balance</th></tr>
              </thead>
              <tbody>
                {result.schedule.map((row) => (
                  <tr key={row.month}>
                    <td>{row.month}</td>
                    <td>{formatINR(row.emi)}</td>
                    <td>{formatINR(row.principal)}</td>
                    <td>{formatINR(row.interest)}</td>
                    <td>{formatINR(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}

function Field({ label, error, ...inputProps }) {
  return (
    <label className="field">
      {label}
      <input type="number" required aria-invalid={Boolean(error)} {...inputProps} />
      {error && <span className="error">{error}</span>}
    </label>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}