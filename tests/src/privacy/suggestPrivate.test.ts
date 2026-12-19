import { describe, expect, it } from 'vitest';
import { suggestPrivate } from '../../../src/privacy/suggestPrivate';
import type { EvidenceItem } from '../../../src/types';

function makeItem(text: string): EvidenceItem {
  return {
    id: 'E1',
    source: 'notes.md',
    author: 'Me',
    date: '2026-01-01',
    kind: 'journal',
    text,
    isPrivate: false,
  };
}

describe('suggestPrivate', () => {
  it('flags health, currency amounts, salary, and email addresses', () => {
    expect(suggestPrivate(makeItem('Started therapy on Tuesdays.'))).toBe(true);
    expect(suggestPrivate(makeItem('Doctor adjusted my medication.'))).toBe(true);
    expect(suggestPrivate(makeItem('Paid $450 for lab work.'))).toBe(true);
    expect(suggestPrivate(makeItem('Negotiated salary for 2026.'))).toBe(true);
    expect(suggestPrivate(makeItem('Sent note to jane.doe@example.com'))).toBe(true);
  });

  it('returns false for ordinary non-sensitive text', () => {
    expect(suggestPrivate(makeItem('Shipped the Q1 dashboard with the team.'))).toBe(false);
  });
});
