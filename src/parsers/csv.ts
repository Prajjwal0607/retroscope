import Papa from 'papaparse';
import { parseLeadingDate } from './date';
import type { RawEvidenceItem } from './text';

const DATE_COLUMN_RE = /^(date|day|created|invoice_date|paid_date)$/i;

/** Parse a CSV string into one evidence item per row with date column detection. */
export function parseCsvFile(
  content: string,
  fileName: string,
  author: string,
): RawEvidenceItem[] {
  const parsed = Papa.parse<Record<string, string>>(content, {
    header: true,
    skipEmptyLines: true,
  });

  const fields = parsed.meta.fields ?? [];
  const dateColumn = fields.find((field) => DATE_COLUMN_RE.test(field.trim())) ?? null;
  const items: RawEvidenceItem[] = [];

  for (const row of parsed.data) {
    const pairs: string[] = [];
    for (const field of fields) {
      const val = (row[field] ?? '').trim();
      if (val) {
        pairs.push(`${field}: ${val}`);
      }
    }
    if (pairs.length === 0) continue;

    const rawDate = dateColumn ? (row[dateColumn] ?? '').trim() : '';
    const date = rawDate ? parseLeadingDate(rawDate) : null;

    items.push({
      source: fileName,
      author,
      date,
      kind: 'csv',
      text: pairs.join('; '),
      isPrivate: false,
    });
  }

  return items;
}
