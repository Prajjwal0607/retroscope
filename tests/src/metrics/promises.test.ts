import { describe, expect, it } from 'vitest';
import { findPromises } from '../../../src/metrics/promises';
import type { EvidenceItem } from '../../../src/types';

describe('findPromises', () => {
  it('detects kept, broken, and silent promises from later same-author evidence', () => {
    const items: EvidenceItem[] = [
      {
        id: 'E1',
        source: 'journal.md',
        author: 'Me',
        date: '2026-01-10',
        kind: 'journal',
        text: 'I will publish the weekly newsletter. We will migrate backups. Plan to learn Rust.',
        isPrivate: false,
      },
      {
        id: 'E2',
        source: 'journal.md',
        author: 'Alex',
        date: '2026-02-01',
        kind: 'journal',
        text: 'I never started Rust either.',
        isPrivate: false,
      },
      {
        id: 'E3',
        source: 'journal.md',
        author: 'Me',
        date: '2026-02-05',
        kind: 'journal',
        text: 'Published the weekly newsletter every Friday.',
        isPrivate: false,
      },
      {
        id: 'E4',
        source: 'retro.md',
        author: 'Me',
        date: '2026-03-01',
        kind: 'retro',
        text: 'Missed the backups migration deadline completely.',
        isPrivate: false,
      },
    ];

    const promises = findPromises(items);
    expect(promises).toHaveLength(3);
    expect(promises[0]).toMatchObject({ status: 'kept', laterEvidenceIds: ['E3'] });
    expect(promises[1]).toMatchObject({ status: 'broken', laterEvidenceIds: ['E4'] });
    expect(promises[2]).toMatchObject({ status: 'silent', laterEvidenceIds: [] });
  });
});
