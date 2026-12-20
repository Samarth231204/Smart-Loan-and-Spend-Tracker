export const RULES = [
    ['EMI', /\b(emi|loan|nach|ecs)\b/i],
    ['Rent', /\b(rent|landlord)\b/i],
    ['Food', /\b(swiggy|zomato|restaurant|cafe|dinner|lunch|breakfast|food|grocer(y|ies)|blinkit|zepto|bigbasket|big bazaar|dominos|kfc|starbucks)\b/i],
    ['Travel', /\b(uber|ola|rapido|irctc|indigo|flight|train|metro|bus|cab|taxi|petrol|fuel|makemytrip)\b/i],
    ['Shopping', /\b(amazon|flipkart|myntra|ajio|nykaa|meesho|mall|store|shopping|purchase)\b/i],
  ];
  
  export function categoriseByRules(description) {
    return RULES.find(([, pattern]) => pattern.test(description))?.[0] ?? 'Other';
  }