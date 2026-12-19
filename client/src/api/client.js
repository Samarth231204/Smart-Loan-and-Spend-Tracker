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
  
  export const calculateEmi = (input) =>
    request('/emi', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });