import { describe, expect, it } from 'vitest';
import { removeLeakedSentences } from '../../../src/privacy/removeLeaks';

describe('removeLeakedSentences', () => {
  it('removes matched leaked sentences and reports the count', () => {
    const markdown = [
      'This year I shipped three major features.',
      'I also started therapy in March.',
      'Overall the team grew stronger.',
    ].join(' ');

    const result = removeLeakedSentences(markdown, [
      { sentence: 'I also started therapy in March.', privateItemId: 'E2' },
    ]);

    expect(result.removedCount).toBe(1);
    expect(result.markdown).not.toContain('therapy');
    expect(result.markdown).toContain('This year I shipped three major features.');
    expect(result.markdown).toContain('Overall the team grew stronger.');
  });
});
