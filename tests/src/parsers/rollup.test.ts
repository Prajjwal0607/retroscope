import { describe, expect, it } from 'vitest';
import { createMonthlyRollups } from '../../../src/parsers/rollup';
import type { EvidenceItem } from '../../../src/types';

describe('createMonthlyRollups', () => {
  it('creates one rollup per CSV/ICS source and month with counts and coversIds', () => {
    const items: EvidenceItem[] = [
      { id: 'E1', source: 'jira.csv', author: 'Asha', date: '2026-03-01', kind: 'csv', text: 'category: Done; note: Fix CI', isPrivate: false },
      { id: 'E2', source: 'jira.csv', author: 'Ben', date: '2026-03-10', kind: 'csv', text: 'category: Bug; note: Flaky tests', isPrivate: false },
      { id: 'E3', source: 'notes.md', author: 'Asha', date: '2026-03-11', kind: 'journal', text: 'Journal entry', isPrivate: false },
    ];

    const rollups = createMonthlyRollups(items, 4);
    expect(rollups).toHaveLength(1);
    expect(rollups[0]).toMatchObject({
      id: 'E4',
      source: 'jira.csv',
      date: '2026-03-01',
      isRollup: true,
      coversIds: ['E1', 'E2'],
    });
    expect(rollups[0].text).toContain('2 rows');
    expect(rollups[0].text).toContain('Asha 1, Ben 1');
  });
});
