import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import EmiCalculator from './EmiCalculator.jsx';
import { calculateEmi, ApiError } from '../api/client.js';

// Replace only calculateEmi; keep the real ApiError class.
vi.mock('../api/client.js', async (importOriginal) => ({ ...(await importOriginal()), calculateEmi: vi.fn() }));

const RESULT = {
  emi: 8791.59, totalInterest: 5499.05, totalPayment: 105499.05,
  schedule: [
    { month: 1, emi: 8791.59, principal: 7958.26, interest: 833.33, balance: 92041.74 },
    { month: 2, emi: 8791.59, principal: 8024.58, interest: 767.01, balance: 84017.16 },
  ],
};

async function submit({ principal = '100000', annualRate = '10', months = '12' } = {}) {
  const user = userEvent.setup();
  for (const [label, value] of [[/loan amount/i, principal], [/interest rate/i, annualRate], [/tenure/i, months]]) {
    await user.clear(screen.getByLabelText(label));
    await user.type(screen.getByLabelText(label), value);
  }
  await user.click(screen.getByRole('button', { name: /calculate/i }));
}

describe('EmiCalculator', () => {
  beforeEach(() => {
    vi.mocked(calculateEmi).mockReset();
    render(<EmiCalculator />);
  });

  it('sends numbers (not strings) and shows the EMI, totals and schedule', async () => {
    vi.mocked(calculateEmi).mockResolvedValue(RESULT);
    await submit();

    expect(calculateEmi).toHaveBeenCalledWith({ principal: 100000, annualRate: 10, months: 12 });
    expect(await screen.findByText('₹8,791.59', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getByText('₹5,499.05')).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(3); // header + 2 months
  });

  it('shows a validation message next to the field the server rejected', async () => {
    vi.mocked(calculateEmi).mockRejectedValue(
      new ApiError('Validation failed', 400, [{ field: 'months', message: 'Tenure cannot exceed 600 months' }]),
    );
    await submit({ months: '700' });

    expect(await screen.findByText('Tenure cannot exceed 600 months')).toBeInTheDocument();
    expect(screen.getByLabelText(/tenure/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows a general error when the server is unreachable', async () => {
    vi.mocked(calculateEmi).mockRejectedValue(new ApiError('Cannot reach the server. Is it running?', 0));
    await submit();

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});