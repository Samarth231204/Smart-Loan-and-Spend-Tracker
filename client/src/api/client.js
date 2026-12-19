export class ApiError extends Error {
    constructor(message, status, details = []) {
      super(message);
      this.status = status;
      this.details = details;
    }
  }
  
  async function request(path, options) {
    let res;
    try {
      res = await fetch(`/api${path}`, options);
    } catch {
      throw new ApiError('Cannot reach the server. Is it running?', 0);
    }
    const body = await res.json().catch(() => null);
    if (!res.ok) throw new ApiError(body?.error?.message ?? `Request failed (${res.status})`, res.status, body?.error?.details);
    return body;
  }
  
  const toQuery = (params) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
    return query.size ? `?${query}` : '';
  };
  
  export const calculateEmi = (input) =>
    request('/emi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
  
  export function uploadStatement(file) {
    const form = new FormData();
    form.append('file', file);
    return request('/transactions/upload', { method: 'POST', body: form });
  }
  
  export const getTransactions = ({ month, page, limit }) => request(`/transactions${toQuery({ month, page, limit })}`);
  
  export const getSummary = (month) => request(`/transactions/summary${toQuery({ month })}`);