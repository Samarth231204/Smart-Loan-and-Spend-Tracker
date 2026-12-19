import { useState } from 'react';
import { getTransactions } from '../api/client.js';
import { useApi } from '../hooks/useApi.js';
import { formatINR } from '../utils/format.js';

const PAGE_SIZE = 20;

export default function TransactionsTable({ month }) {
  const [page, setPage] = useState(1);
  const { data, error, loading } = useApi(() => getTransactions({ month, page, limit: PAGE_SIZE }), [month, page]);

  if (error) return <section className="card"><h2>Transactions</h2><p className="error" role="alert">{error.message}</p></section>;
  if (!data) return <section className="card"><h2>Transactions</h2><p className="muted">Loading…</p></section>;

  const { data: rows, pagination } = data;
  return (
    <section className="card">
      <h2>Transactions</h2>
      {rows.length === 0 ? (
        <p className="muted">No transactions{month ? ' for this month' : ' yet — upload a statement above'}.</p>
      ) : (
        <>
          <div className="table-wrap">
            <table aria-busy={loading}>
              <thead>
                <tr><th>Date</th><th className="text">Description</th><th className="text">Category</th><th>Amount</th></tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id}>
                    <td>{t.date}</td>
                    <td className="text">{t.description}</td>
                    <td className="text"><span className="badge">{t.category}</span></td>
                    <td className={t.amount < 0 ? 'debit' : 'credit'}>{formatINR(t.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <nav className="pager" aria-label="Pagination">
            <button type="button" onClick={() => setPage(page - 1)} disabled={page <= 1 || loading}>Previous</button>
            <span>Page {pagination.page} of {pagination.totalPages} · {pagination.total} transactions</span>
            <button type="button" onClick={() => setPage(page + 1)} disabled={page >= pagination.totalPages || loading}>Next</button>
          </nav>
        </>
      )}
    </section>
  );
}