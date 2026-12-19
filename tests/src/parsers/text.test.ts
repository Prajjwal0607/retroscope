import { describe, expect, it } from 'vitest';
import { parseTextFile } from '../../../src/parsers/text';

describe('parseTextFile', () => {
  it('splits paragraphs and propagates dates from headings and lines', () => {
    const md = [
      '# 2026-03-03',
      'First reflection paragraph.',
      '',
      'March 15, 2026 Started a new project.',
      '',
      '04/01/2026',
      'Follow-up entry.',
    ].join('\n');

    const items = parseTextFile(md, 'journal.md', 'Me');
    expect(items).toHaveLength(3);
    expect(items[0]).toMatchObject({
      date: '2026-03-03',
      kind: 'journal',
      text: 'First reflection paragraph.',
    });
    expect(items[1]).toMatchObject({
      date: '2026-03-15',
      text: 'March 15, 2026 Started a new project.',
    });
    expect(items[2]).toMatchObject({
      date: '2026-04-01',
      text: '04/01/2026 Follow-up entry.',
    });
  });

  it('sets kind to retro when filename contains retro', () => {
    const items = parseTextFile('Team felt stretched in Q2.', 'q2-retro.txt', 'Alex');
    expect(items).toHaveLength(1);
    expect(items[0].kind).toBe('retro');
    expect(items[0].author).toBe('Alex');
  });
});
