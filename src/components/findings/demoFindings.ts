import type { EvidenceItem, Finding } from '../../types';
import { validateFindings } from '../../ai/validate';

/** Build labelled precomputed demo findings from current evidence when AI is unavailable. */
export function buildDemoFindings(evidence: ReadonlyArray<EvidenceItem>): Finding[] {
  if (evidence.length === 0) return [];
  const sampleIds = evidence.slice(0, 3).map((item) => item.id);
  const raw = [
    {
      id: 'DEMO-1',
      title: 'Demo: Recurring workload pattern across uploaded entries',
      summary:
        'Precomputed demo output: your uploaded records show recurring themes worth reviewing in detail.',
      type: 'pattern' as const,
      evidenceIds: sampleIds,
      authors: [],
      confidence: 'medium' as const,
      caveat: 'Precomputed Demo mode output.',
      months: evidence
        .slice(0, 3)
        .map((e) => (e.date ? e.date.slice(0, 7) : 'unknown'))
        .filter((v, i, a) => a.indexOf(v) === i),
    },
  ];
  return validateFindings(raw, evidence).map((f) => ({ ...f, isPrivate: false }));
}
