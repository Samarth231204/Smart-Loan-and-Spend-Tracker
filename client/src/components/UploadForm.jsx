import { useState } from 'react';
import { uploadStatement } from '../api/client.js';

export default function UploadForm({ onUploaded }) {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      setResult(await uploadStatement(file));
      e.target.reset();
      setFile(null);
      onUploaded();
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="card">
      <h2>Import bank statement</h2>
      <form onSubmit={handleSubmit} className="form-row">
        <label className="field">
          CSV file (date, description, amount · max 1 MB)
          <input type="file" accept=".csv,text/csv" onChange={(e) => setFile(e.target.files[0] ?? null)} />
        </label>
        <button type="submit" disabled={!file || loading}>{loading ? 'Uploading…' : 'Upload'}</button>
      </form>

      {error && <p className="error" role="alert">{error.message}</p>}

      {result && (
        <div className="upload-result" role="status">
          <p>
            Imported <strong>{result.imported}</strong> · duplicates skipped <strong>{result.duplicates}</strong> ·
            invalid <strong>{result.invalid.length}</strong> · categorised by AI <strong>{result.categorisedBy.ai}</strong>,
            by rules <strong>{result.categorisedBy.rules}</strong>
          </p>
          {result.invalid.length > 0 && (
            <ul className="invalid-rows">
              {result.invalid.map(({ line, reason }) => (
                <li key={line}>Line {line}: {reason}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}