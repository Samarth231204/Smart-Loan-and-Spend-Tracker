import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import MonthlySummary from './MonthlySummary.jsx';
import { getSummary } from '../api/client.js';

vi.mock('../api/client.js', async (importOriginal) => ({ ...(await importOriginal()), getSummary: vi.fn() }));

const SUMMARY = [
  {
    month: '2026-01',
    total: 20000,
    categories: [
      { category: 'Rent', amount: 15000, count: 1 },
      { category: 'Food', amount: 5000, count: 12 },
    ],
  },
];

describe('MonthlySummary', () => {
  beforeEach(() => {
    vi.mocked(getSummary).mockReset();
  });

  it('shows each month with its total and a bar per category sized by share of spend', async () => {
    vi.mocked(getSummary).mockResolvedValue(SUMMARY);
    const { container } = render(<MonthlySummary month="" version={0} />);

    expect(await screen.findByRole('heading', { name: 'January 2026' })).toBeInTheDocument();
    expect(screen.getByText('₹20,000.00')).toBeInTheDocument();
    const widths = [...container.querySelectorAll('.bar')].map((bar) => bar.style.width);
    expect(widths).toEqual(['75%', '25%']);
  });

  it('refetches when a new upload bumps the version', async () => {
    vi.mocked(getSummary).mockResolvedValue(SUMMARY);
    const { rerender } = render(<MonthlySummary month="2026-01" version={0} />);
    await screen.findByText('January 2026');

    rerender(<MonthlySummary month="2026-01" version={1} />);
    await vi.waitFor(() => expect(getSummary).toHaveBeenCalledTimes(2));
    expect(getSummary).toHaveBeenLastCalledWith('2026-01');
  });

  it('shows an empty state when there is no spending', async () => {
    vi.mocked(getSummary).mockResolvedValue([]);
    render(<MonthlySummary month="" version={0} />);
    expect(await screen.findByText(/No spending to summarise yet/)).toBeInTheDocument();
  });
});