import type { EvidenceItem } from '../types';

const SIGNAL_RE = /\b(disagree|incident|outage|burnout|exhausted|stressed|broken|missed|late)\b/i;

/** Count occurrences of values and format top entries. */
function formatTopCounts(values: string[], limit: number): string {
  const counts = new Map<string, number>();
  for (const val of values) {
    if (!val) continue;
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name, count]) => `${name} ${count}`)
    .join(', ');
}

/** Extract a short notable snippet from a group of evidence items. */
function pickNotableSnippet(group: EvidenceItem[]): string {
  const signalItem = group.find((item) => SIGNAL_RE.test(item.text)) ?? group[0];
  const text = signalItem.text.replace(/\s+/g, ' ').trim();
  return text.length > 90 ? `${text.slice(0, 89)}…` : text;
}

/** Create one monthly rollup evidence item per CSV/ICS source file and month. */
export function createMonthlyRollups(
  items: ReadonlyArray<EvidenceItem>,
  startNumber: number,
): EvidenceItem[] {
  const groups = new Map<string, EvidenceItem[]>();

  for (const item of items) {
    if (item.kind !== 'csv' && item.kind !== 'calendar') continue;
    const month = item.date ? item.date.slice(0, 7) : 'unknown';
    const key = `${item.source}::${month}`;
    const bucket = groups.get(key) ?? [];
    bucket.push(item);
    groups.set(key, bucket);
  }

  const rollups: EvidenceItem[] = [];
  let index = 0;

  for (const [key, group] of groups.entries()) {
    const [source, month] = key.split('::');
    const authors = Array.from(new Set(group.map((g) => g.author).filter(Boolean)));
    const authorCounts = formatTopCounts(group.map((g) => g.author), 4);
    const categories = group
      .map((g) => /\bcategory:\s*([^;]+)/i.exec(g.text)?.[1]?.trim() ?? '')
      .filter(Boolean);
    const catSummary = categories.length > 0 ? ` (${formatTopCounts(categories, 3)})` : '';
    const notable = pickNotableSnippet(group);
    const label = group[0].kind === 'calendar' ? 'events' : 'rows';
    const text = `${source} · ${month} · ${group.length} ${label}${catSummary}; authors: ${authorCounts}; notable: '${notable}'`;

    rollups.push({
      id: `E${startNumber + index}`,
      source,
      author: authors.join(', ') || 'Team',
      date: month === 'unknown' ? null : `${month}-01`,
      kind: group[0].kind,
      text,
      isPrivate: false,
      isRollup: true,
      coversIds: group.map((g) => g.id),
    });
    index += 1;
  }

  return rollups;
}
