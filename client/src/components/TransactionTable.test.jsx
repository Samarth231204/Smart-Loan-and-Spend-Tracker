import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TransactionsTable from './TransactionsTable.jsx';
import { getTransactions, ApiError } from '../api/client.js';

vi.mock('../api/client.js', async (importOriginal) => ({ ...(await importOriginal()), getTransactions: vi.fn() }));

const page = (n, totalPages = 2) => ({
  data: [{ id: n, date: `2026-01-0${n}`, description: `Swiggy order ${n}`, amount: -450.5, category: 'Food' }],
  pagination: { page: n, limit: 20, total: 21, totalPages },
});

describe('TransactionsTable', () => {
  beforeEach(() => {
    vi.mocked(getTransactions).mockReset();
  });

  it('renders a page of transactions with formatted amounts', async () => {
    vi.mocked(getTransactions).mockResolvedValue(page(1));
    render(<TransactionsTable month="" />);

    const row = (await screen.findByText('Swiggy order 1')).closest('tr');
    expect(within(row).getByText('Food')).toBeInTheDocument();
    expect(within(row).getByText('-₹450.50')).toBeInTheDocument();
    expect(screen.getByText(/Page 1 of 2 · 21 transactions/)).toBeInTheDocument();
    expect(getTransactions).toHaveBeenCalledWith({ month: '', page: 1, limit: 20 });
  });

  it('loads the next page and disables Next on the last page', async () => {
    vi.mocked(getTransactions).mockImplementation(async ({ page: n }) => page(n));
    render(<TransactionsTable month="2026-01" />);
    const user = userEvent.setup();

    expect(await screen.findByRole('button', { name: 'Previous' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(await screen.findByText('Swiggy order 2')).toBeInTheDocument();
    expect(getTransactions).toHaveBeenLastCalledWith({ month: '2026-01', page: 2, limit: 20 });
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });

  it('shows an empty state when there are no transactions', async () => {
    vi.mocked(getTransactions).mockResolvedValue({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
    render(<TransactionsTable month="" />);
    expect(await screen.findByText(/No transactions yet/)).toBeInTheDocument();
  });

  it('shows an error message when loading fails', async () => {
    vi.mocked(getTransactions).mockRejectedValue(new ApiError('Cannot reach the server. Is it running?', 0));
    render(<TransactionsTable month="" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server');
  });
});