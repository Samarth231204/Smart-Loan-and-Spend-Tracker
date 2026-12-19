const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });
const monthName = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export const formatINR = (amount) => inr.format(amount);

export const formatMonth = (yyyyMm) => monthName.format(new Date(`${yyyyMm}-01T00:00:00Z`));