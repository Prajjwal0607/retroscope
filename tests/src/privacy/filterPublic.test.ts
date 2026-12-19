import { describe, expect, it } from 'vitest';
import { filterPublicEvidence, filterPublicFindings } from '../../../src/privacy/filterPublic';
import type { EvidenceItem, Finding } from '../../../src/types';

describe('filterPublic', () => {
  it('removes private evidence items and private findings', () => {
    const items: EvidenceItem[] = [
      { id: 'E1', source: 'a.md', author: 'Me', date: null, kind: 'journal', text: 'pub', isPrivate: false },
      { id: 'E2', source: 'a.md', author: 'Me', date: null, kind: 'journal', text: 'sec', isPrivate: true },
    ];
    const findings: Finding[] = [
      {
        id: 'F1',
        title: 'Public',
        summary: 'ok',
        type: 'pattern',
        evidenceIds: ['E1'],
        authors: ['Me'],
        confidence: 'high',
        caveat: '',
        months: ['2026-01'],
        isPrivate: false,
      },
      {
        id: 'F2',
        title: 'Private',
        summary: 'secret',
        type: 'blind_spot',
        evidenceIds: ['E2'],
        authors: ['Me'],
        confidence: 'thin',
        caveat: 'Only 1 item.',
        months: ['2026-02'],
        isPrivate: true,
      },
    ];

    expect(filterPublicEvidence(items).map((i) => i.id)).toEqual(['E1']);
    expect(filterPublicFindings(findings).map((f) => f.id)).toEqual(['F1']);
  });
});
