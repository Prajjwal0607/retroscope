import { describe, expect, it } from 'vitest';
import { MAX_EVIDENCE_ITEMS, MAX_ITEM_CHARS } from '../../../src/config';
import { parseFiles } from '../../../src/parsers';

describe('parseFiles', () => {
  it('assigns sequential E1.. IDs across files and truncates long text', () => {
    const longText = 'a'.repeat(MAX_ITEM_CHARS + 50);
    const result = parseFiles(
      [
        { name: 'notes.md', author: 'Me', kind: 'journal' },
        { name: 'spend.csv', author: 'Me', kind: 'csv' },
        { name: 'bad.pdf', author: 'Me', kind: 'note' },
      ],
      [
        `2026-01-02\n${longText}`,
        'date,amount\n2026-01-03,45',
        'binary',
      ],
    );

    expect(result.items).toHaveLength(2);
    expect(result.items[0].id).toBe('E1');
    expect(result.items[0].text.length).toBe(MAX_ITEM_CHARS);
    expect(result.items[1].id).toBe('E2');
    expect(result.warnings).toContain('Unsupported file type for "bad.pdf".');
  });

  it('enforces MAX_EVIDENCE_ITEMS limit with a warning', () => {
    const rows = Array.from({ length: MAX_EVIDENCE_ITEMS + 10 }, (_, i) => `2026-01-01,item ${i}`);
    const csv = ['date,note', ...rows].join('\n');
    const result = parseFiles([{ name: 'many.csv', author: 'Me', kind: 'csv' }], [csv]);

    expect(result.items).toHaveLength(MAX_EVIDENCE_ITEMS);
    expect(result.warnings[0]).toContain(`${MAX_EVIDENCE_ITEMS}`);
  });
});
