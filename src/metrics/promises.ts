import type { EvidenceItem, PromiseItem } from '../types';

const PROMISE_CUE_RE = /\b(i will|we will|going to|plan to|action item)\b|AI:/i;
const BROKEN_CUE_RE =
  /\b(didn't|did not|never|missed|dropped|skipped|failed|couldn't|could not|abandoned|broken|forgot|cancelled|canceled)\b/i;

const STOP_WORDS = new Set([
  'will',
  'going',
  'plan',
  'action',
  'item',
  'with',
  'that',
  'this',
  'from',
  'have',
  'next',
  'week',
  'month',
  'year',
  'make',
  'more',
  'every',
  'about',
  'into',
  'them',
  'then',
  'they',
  'your',
]);

/** Extract significant lowercase keywords (>= 4 chars, excluding stop words). */
function extractKeywords(text: string): string[] {
  const words = text.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  return Array.from(new Set(words.filter((w) => !STOP_WORDS.has(w))));
}

/** Determine whether item B is later than item A by date or index. */
function isLaterItem(a: EvidenceItem, idxA: number, b: EvidenceItem, idxB: number): boolean {
  if (a.date && b.date) {
    if (b.date > a.date) return true;
    if (b.date < a.date) return false;
  }
  return idxB > idxA;
}

/** Find commitment sentences and check later same-author evidence for kept/broken/silent status. */
export function findPromises(items: ReadonlyArray<EvidenceItem>): PromiseItem[] {
  const promises: PromiseItem[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.isRollup) continue;
    const sentences = item.text
      .split(/(?<=[.!?])\s+|\n+/)
      .map((s) => s.trim())
      .filter(Boolean);

    for (const sentence of sentences) {
      if (!PROMISE_CUE_RE.test(sentence)) continue;

      const keywords = extractKeywords(sentence);
      const laterMatches: EvidenceItem[] = [];

      for (let j = 0; j < items.length; j++) {
        if (j === i) continue;
        const candidate = items[j];
        if (candidate.author !== item.author) continue;
        if (!isLaterItem(item, i, candidate, j)) continue;

        const lower = candidate.text.toLowerCase();
        const hasOverlap = keywords.some((kw) => lower.includes(kw));
        if (hasOverlap) {
          laterMatches.push(candidate);
        }
      }

      const status: PromiseItem['status'] =
        laterMatches.length === 0
          ? 'silent'
          : laterMatches.some((m) => BROKEN_CUE_RE.test(m.text))
            ? 'broken'
            : 'kept';

      promises.push({
        id: `P${promises.length + 1}`,
        evidenceId: item.id,
        author: item.author,
        date: item.date,
        text: sentence,
        status,
        laterEvidenceIds: laterMatches.map((m) => m.id),
      });
    }
  }

  return promises;
}
