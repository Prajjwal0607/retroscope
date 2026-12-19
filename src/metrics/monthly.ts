import { LATE_HOUR, NEGATIVE_WORDS } from '../config';
import type { EvidenceItem, MonthMetrics } from '../types';

const TIME_RANGE_RE = /\((\d{2}):(\d{2})[–-](\d{2}):(\d{2})\)/;
const START_TIME_RE = /\((\d{2}):(\d{2})/;
const KV_AMOUNT_RE = /\b(amount|spend|expense|income|invoice_amount)\s*:\s*([^;]+)/gi;
const NEGATIVE_RE = new RegExp(`\\b(${NEGATIVE_WORDS.join('|')})\\b`, 'gi');

/** Parse numeric value from a formatted currency/number string. */
function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/[^0-9.-]/g, '');
  if (!cleaned) return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

/** Extract meeting duration in hours and start hour from a calendar item's text. */
function parseCalendarTiming(text: string): { hours: number; isLate: boolean } {
  const range = TIME_RANGE_RE.exec(text);
  if (range) {
    const startH = Number(range[1]);
    const startM = Number(range[2]);
    const endH = Number(range[3]);
    const endM = Number(range[4]);
    let minutes = endH * 60 + endM - (startH * 60 + startM);
    if (minutes < 0) minutes += 24 * 60;
    return { hours: minutes / 60, isLate: startH >= LATE_HOUR };
  }
  const single = START_TIME_RE.exec(text);
  if (single) {
    return { hours: 0, isLate: Number(single[1]) >= LATE_HOUR };
  }
  return { hours: 0, isLate: false };
}

/** Extract spend and income amounts from a CSV item's text and source name. */
function parseMoneyValues(item: EvidenceItem): { spend: number; income: number } {
  let spend = 0;
  let income = 0;
  const isInvoiceFile = item.source.toLowerCase().includes('invoice');
  const isExpenseText = /\bcategory\s*:\s*expense\b/i.test(item.text);

  let match: RegExpExecArray | null;
  KV_AMOUNT_RE.lastIndex = 0;
  while ((match = KV_AMOUNT_RE.exec(item.text)) !== null) {
    const key = match[1].toLowerCase();
    const num = parseNumber(match[2]);
    if (num === null) continue;

    if (key === 'income' || key === 'invoice_amount' || (key === 'amount' && isInvoiceFile)) {
      if (num > 0) income += num;
      else spend += Math.abs(num);
    } else if (key === 'spend' || key === 'expense') {
      spend += Math.abs(num);
    } else if (key === 'amount') {
      if (num < 0 || isExpenseText) spend += Math.abs(num);
    }
  }
  return { spend, income };
}

/** Compute monthly metrics grouped by month (YYYY-MM) and author. */
export function computeMonthlyMetrics(items: EvidenceItem[]): MonthMetrics[] {
  const buckets = new Map<string, MonthMetrics>();

  for (const item of items) {
    if (item.isRollup) continue;
    const month = item.date ? item.date.slice(0, 7) : 'unknown';
    const key = `${month}::${item.author}`;
    let row = buckets.get(key);
    if (!row) {
      row = {
        month,
        author: item.author,
        entries: 0,
        events: 0,
        meetingHours: 0,
        lateEvents: 0,
        spend: 0,
        income: 0,
        incidents: 0,
        negativeWords: 0,
      };
      buckets.set(key, row);
    }

    row.entries += 1;

    if (item.kind === 'calendar') {
      row.events += 1;
      const timing = parseCalendarTiming(item.text);
      row.meetingHours = Math.round((row.meetingHours + timing.hours) * 100) / 100;
      if (timing.isLate) row.lateEvents += 1;
    }

    if (item.kind === 'csv') {
      const money = parseMoneyValues(item);
      row.spend = Math.round((row.spend + money.spend) * 100) / 100;
      row.income = Math.round((row.income + money.income) * 100) / 100;
      if (item.source.toLowerCase().includes('incident')) {
        row.incidents += 1;
      }
    }

    const negMatches = item.text.match(NEGATIVE_RE);
    if (negMatches) {
      row.negativeWords += negMatches.length;
    }
  }

  return Array.from(buckets.values()).sort((a, b) =>
    a.month === b.month ? a.author.localeCompare(b.author) : a.month.localeCompare(b.month),
  );
}

/** Format monthly metrics into a concise text block for AI prompts. */
export function summariseMetrics(metrics: MonthMetrics[]): string {
  if (metrics.length === 0) return 'No monthly metrics available.';
  return metrics
    .map(
      (m) =>
        `${m.month} (${m.author}): entries=${m.entries}, events=${m.events}, ` +
        `meetingHours=${m.meetingHours}, lateEvents=${m.lateEvents}, spend=${m.spend}, ` +
        `income=${m.income}, incidents=${m.incidents}, negativeWords=${m.negativeWords}`,
    )
    .join('\n');
}
