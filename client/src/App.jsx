import { useState } from 'react';
import EmiCalculator from './components/EmiCalculator.jsx';
import UploadForm from './components/UploadForm.jsx';
import TransactionsTable from './components/TransactionsTable.jsx';
import MonthlySummary from './components/MonthlySummary.jsx';

export default function App() {
  const [month, setMonth] = useState('');
  const [version, setVersion] = useState(0); // bumped after each upload so lists refetch

  return (
    <>
      <header className="app-header">
        <h1>Smart Loan &amp; Spend Tracker</h1>
      </header>
      <main>
        <EmiCalculator />
        <UploadForm onUploaded={() => setVersion((v) => v + 1)} />

        <div className="filter-bar">
          <label className="field">
            Filter by month
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
          </label>
          {month && <button type="button" className="link" onClick={() => setMonth('')}>Show all months</button>}
        </div>

        <MonthlySummary month={month} version={version} />
        {/* A new key remounts the table, resetting it to page 1 when the filter or data changes. */}
        <TransactionsTable key={`${month}-${version}`} month={month} />
      </main>
    </>
  );
}