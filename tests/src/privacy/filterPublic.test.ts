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
      { id: 'F1', title: 'Public', summary: 'ok', evidenceIds: ['E1'], confidence: 'high', isPrivate: false },
      { id: 'F2', title: 'Private', summary: 'secret', evidenceIds: ['E2'], confidence: 'thin', isPrivate: true },
    ];

    expect(filterPublicEvidence(items).map((i) => i.id)).toEqual(['E1']);
    expect(filterPublicFindings(findings).map((f) => f.id)).toEqual(['F1']);
  });
});
