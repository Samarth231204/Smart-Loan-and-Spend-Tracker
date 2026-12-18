const PATTERNS = [
    [/[\w.+-]+@[\w.-]+/g, '[ID]'],            // UPI IDs (name@okaxis) and email addresses
    [/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[PAN]'],      // PAN card numbers
    [/\d(?:[ -]?\d){5,}/g, '[NUMBER]'],        // account, card, phone, reference numbers (6+ digits)
  ];
  
  export const redact = (text) => PATTERNS.reduce((out, [pattern, label]) => out.replace(pattern, label), text);