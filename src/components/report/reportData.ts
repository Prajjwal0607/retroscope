import type { ClaimCheckResult } from '../../ai';
import { computeMonthlyMetrics, findPromises } from '../../metrics';
import type { EvidenceItem, Finding, FindingType, PromiseItem } from '../../types';
import type { Datum } from './charts';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const FINDING_TYPE_LABELS: Record<FindingType, string> = {
  pattern: 'Pattern',
  turning_point: 'Turning point',
  blind_spot: 'Blind spot',
  broken_promise: 'Broken promise',
  disagreement: 'Disagreement',
};

/** "2026-03" → "Mar"; with the year when the data spans more than one year. */
export function monthLabel(month: string, withYear = false): string {
  const [year, mm] = month.split('-');
  const name = MONTH_NAMES[Number(mm) - 1] ?? month;
  return withYear ? `${name} ${year}` : name;
}

export interface MonthRow {
  month: string;
  entries: number;
  meetingHours: number;
  lateEvents: number;
  spend: number;
  income: number;
  negativeWords: number;
}

export interface ReportData {
  evidenceCount: number;
  privateCount: number;
  authors: Datum[];
  sources: Datum[];
  months: MonthRow[];
  activity: Datum[];
  strain: Datum[];
  spend: Datum[];
  meetingHours: Datum[];
  totals: { spend: number; income: number; meetingHours: number; lateEvents: number; negativeWords: number };
  busiestMonth: MonthRow | null;
  toughestMonth: MonthRow | null;
  findingsByType: Datum[];
  confidence: { high: number; medium: number; thin: number };
  promises: PromiseItem[];
  promiseCounts: { kept: number; broken: number; silent: number };
  claimCounts: { supported: number; weak: number; no_evidence: number };
  dateRange: { from: string; to: string } | null;
  takeaways: string[];
}

/** Count values by key and return them sorted descending as chart data. */
function countBy<T>(items: ReadonlyArray<T>, key: (item: T) => string): Datum[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(key(item), (counts.get(key(item)) ?? 0) + 1);
  return Array.from(counts, ([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

/** Aggregate evidence, findings, promises and claim checks into report-ready numbers. All maths is in code. */
export function buildReportData(
  evidence: ReadonlyArray<EvidenceItem>,
  findings: ReadonlyArray<Finding>,
  claims: ReadonlyArray<ClaimCheckResult>,
): ReportData {
  const raw = evidence.filter((item) => !item.isRollup);
  const metrics = computeMonthlyMetrics([...raw]);

  const byMonth = new Map<string, MonthRow>();
  for (const m of metrics) {
    if (!/^\d{4}-\d{2}$/.test(m.month)) continue;
    const row =
      byMonth.get(m.month) ??
      { month: m.month, entries: 0, meetingHours: 0, lateEvents: 0, spend: 0, income: 0, negativeWords: 0 };
    row.entries += m.entries;
    row.meetingHours = Math.round((row.meetingHours + m.meetingHours) * 100) / 100;
    row.lateEvents += m.lateEvents;
    row.spend = Math.round((row.spend + m.spend) * 100) / 100;
    row.income = Math.round((row.income + m.income) * 100) / 100;
    row.negativeWords += m.negativeWords;
    byMonth.set(m.month, row);
  }
  const months = Array.from(byMonth.values()).sort((a, b) => a.month.localeCompare(b.month));
  const multiYear = new Set(months.map((m) => m.month.slice(0, 4))).size > 1;
  const toDatum = (pick: (m: MonthRow) => number) =>
    months.map((m) => ({ label: monthLabel(m.month, multiYear), title: monthLabel(m.month, true), value: pick(m) }));

  const totals = months.reduce(
    (acc, m) => ({
      spend: acc.spend + m.spend,
      income: acc.income + m.income,
      meetingHours: acc.meetingHours + m.meetingHours,
      lateEvents: acc.lateEvents + m.lateEvents,
      negativeWords: acc.negativeWords + m.negativeWords,
    }),
    { spend: 0, income: 0, meetingHours: 0, lateEvents: 0, negativeWords: 0 },
  );

  const busiestMonth = months.reduce<MonthRow | null>((best, m) => (!best || m.entries > best.entries ? m : best), null);
  const toughestMonth = months.reduce<MonthRow | null>(
    (worst, m) => (m.negativeWords > 0 && (!worst || m.negativeWords > worst.negativeWords) ? m : worst),
    null,
  );

  const findingsByType = (Object.keys(FINDING_TYPE_LABELS) as FindingType[]).map((type) => ({
    label: FINDING_TYPE_LABELS[type],
    value: findings.filter((f) => f.type === type).length,
  }));
  const confidence = {
    high: findings.filter((f) => f.confidence === 'high').length,
    medium: findings.filter((f) => f.confidence === 'medium').length,
    thin: findings.filter((f) => f.confidence === 'thin').length,
  };

  const promises = findPromises(evidence);
  const promiseCounts = {
    kept: promises.filter((p) => p.status === 'kept').length,
    broken: promises.filter((p) => p.status === 'broken').length,
    silent: promises.filter((p) => p.status === 'silent').length,
  };
  const claimCounts = {
    supported: claims.filter((c) => c.status === 'supported').length,
    weak: claims.filter((c) => c.status === 'weak').length,
    no_evidence: claims.filter((c) => c.status === 'no_evidence').length,
  };

  const dated = raw.map((i) => i.date).filter((d): d is string => Boolean(d)).sort();
  const dateRange = dated.length > 0 ? { from: dated[0], to: dated[dated.length - 1] } : null;
  const authors = countBy(raw, (i) => i.author || 'Unknown');
  const sources = countBy(raw, (i) => i.source);

  const takeaways: string[] = [];
  if (busiestMonth) {
    takeaways.push(`${monthLabel(busiestMonth.month, true)} was the busiest month, with ${busiestMonth.entries} entries.`);
  }
  if (toughestMonth) {
    takeaways.push(
      `${monthLabel(toughestMonth.month, true)} had the most strain words (${toughestMonth.negativeWords} mentions such as "stressed" or "tired").`,
    );
  }
  if (authors.length > 1) {
    const share = Math.round((authors[0].value / raw.length) * 100);
    takeaways.push(`${authors[0].label} wrote ${share}% of the evidence across ${authors.length} contributors.`);
  }
  const promiseTotal = promises.length;
  if (promiseTotal > 0) {
    takeaways.push(
      `Of ${promiseTotal} "I will / we will" commitments, ${promiseCounts.kept} were kept, ${promiseCounts.broken} look broken and ${promiseCounts.silent} were never mentioned again.`,
    );
  }
  if (findings.length > 0) {
    takeaways.push(
      `${findings.length} findings: ${confidence.high} high confidence, ${confidence.medium} medium, ${confidence.thin} thin.`,
    );
  }
  if (claims.length > 0) {
    takeaways.push(
      `${claimCounts.supported} of ${claims.length} claims are supported by the evidence; ${claimCounts.no_evidence} have none.`,
    );
  }

  return {
    evidenceCount: raw.length,
    privateCount: raw.filter((i) => i.isPrivate).length,
    authors,
    sources,
    months,
    activity: toDatum((m) => m.entries),
    strain: toDatum((m) => m.negativeWords),
    spend: toDatum((m) => m.spend),
    meetingHours: toDatum((m) => m.meetingHours),
    totals,
    busiestMonth,
    toughestMonth,
    findingsByType,
    confidence,
    promises,
    promiseCounts,
    claimCounts,
    dateRange,
    takeaways,
  };
}

/** Render the report as a Markdown document for download. */
export function reportToMarkdown(data: ReportData, profileLabel: string): string {
  const lines: string[] = [
    `# RetroScope report — ${profileLabel}`,
    '',
    data.dateRange ? `Period: ${data.dateRange.from} to ${data.dateRange.to}` : 'Period: unknown',
    '',
    '## Key numbers',
    `- Evidence items: ${data.evidenceCount} (${data.privateCount} private)`,
    `- Contributors: ${data.authors.length}`,
    `- Months covered: ${data.months.length}`,
    `- Promises: ${data.promises.length} (kept ${data.promiseCounts.kept}, broken ${data.promiseCounts.broken}, silent ${data.promiseCounts.silent})`,
    '',
    '## Takeaways',
    ...data.takeaways.map((t) => `- ${t}`),
    '',
    '## Monthly activity',
    '| Month | Entries | Strain words | Spend | Meeting hours |',
    '|---|---|---|---|---|',
    ...data.months.map(
      (m) => `| ${monthLabel(m.month, true)} | ${m.entries} | ${m.negativeWords} | ${m.spend} | ${m.meetingHours} |`,
    ),
    '',
    '## Contributors',
    ...data.authors.map((a) => `- ${a.label}: ${a.value}`),
    '',
    '## Findings by type',
    ...data.findingsByType.map((f) => `- ${f.label}: ${f.value}`),
  ];
  return `${lines.join('\n')}\n`;
}
