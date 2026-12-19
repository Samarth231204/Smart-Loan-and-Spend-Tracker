import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import UploadForm from './UploadForm.jsx';
import { uploadStatement, ApiError } from '../api/client.js';

vi.mock('../api/client.js', async (importOriginal) => ({ ...(await importOriginal()), uploadStatement: vi.fn() }));

const csvFile = () => new File(['date,description,amount\n'], 'statement.csv', { type: 'text/csv' });

describe('UploadForm', () => {
  let onUploaded;
  beforeEach(() => {
    vi.mocked(uploadStatement).mockReset();
    onUploaded = vi.fn();
    render(<UploadForm onUploaded={onUploaded} />);
  });

  it('keeps Upload disabled until a file is chosen', () => {
    expect(screen.getByRole('button', { name: /upload/i })).toBeDisabled();
  });

  it('uploads the chosen file, shows the import report and invalid rows, and notifies the parent', async () => {
    vi.mocked(uploadStatement).mockResolvedValue({
      imported: 10, duplicates: 0, categorisedBy: { ai: 8, rules: 2 },
      invalid: [{ line: 12, reason: 'Invalid date "2026-02-30"' }],
    });
    const user = userEvent.setup();
    const file = csvFile();
    await user.upload(screen.getByLabelText(/csv file/i), file);
    await user.click(screen.getByRole('button', { name: /upload/i }));

    expect(uploadStatement).toHaveBeenCalledWith(file);
    expect(await screen.findByRole('status')).toHaveTextContent(/Imported 10/);
    expect(screen.getByText('Line 12: Invalid date "2026-02-30"')).toBeInTheDocument();
    expect(onUploaded).toHaveBeenCalledOnce();
  });

  it('shows the server error and does not notify the parent', async () => {
    vi.mocked(uploadStatement).mockRejectedValue(new ApiError('Only .csv files are allowed', 400));
    const user = userEvent.setup();
    await user.upload(screen.getByLabelText(/csv file/i), csvFile());
    await user.click(screen.getByRole('button', { name: /upload/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Only .csv files are allowed');
    expect(onUploaded).not.toHaveBeenCalled();
  });
});