import { getSummary } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { formatINR, formatMonth } from '../utils/format.js';

export default function MonthlySummary({ month, version }) {
  const { data: months, error } = useApi(() => getSummary(month), [month, version]);

  return (
    <section className="card">
      <h2>Monthly spend by category</h2>
      {error && <p className="error" role="alert">{error.message}</p>}
      {months?.length === 0 && <p className="muted">No spending to summarise yet.</p>}
      {months?.map(({ month: m, total, categories }) => (
        <article key={m} className="month">
          <header className="month-header">
            <h3>{formatMonth(m)}</h3>
            <strong>{formatINR(total)}</strong>
          </header>
          <ul className="bars">
            {categories.map(({ category, amount, count }) => (
              <li key={category}>
                <span className="bar-label">{category}</span>
                <span className="bar-track">
                  <span className="bar" style={{ width: `${(amount / total) * 100}%` }} />
                </span>
                <span className="bar-value">{formatINR(amount)} <small>({count})</small></span>
              </li>
            ))}
          </ul>
        </article>
      ))}
    </section>
  );
}