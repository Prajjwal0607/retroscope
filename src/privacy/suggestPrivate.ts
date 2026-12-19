import type { EvidenceItem } from '../types';

const HEALTH_RE = /\b(therapy|doctor|diagnosis|medication|anxiety)\b/i;
const SALARY_RE = /\bsalary\b/i;
const CURRENCY_AMOUNT_RE = /(?:[$£€₹]\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*(?:\.\d+)?\s?(?:USD|EUR|GBP|INR)\b)/i;
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

/** Return true when an evidence item looks sensitive (health, currency, salary, email). */
export function suggestPrivate(item: EvidenceItem): boolean {
  const { text } = item;
  return (
    HEALTH_RE.test(text) ||
    SALARY_RE.test(text) ||
    CURRENCY_AMOUNT_RE.test(text) ||
    EMAIL_RE.test(text)
  );
}
