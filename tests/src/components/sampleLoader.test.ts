import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadSampleYear } from '../../../src/components/upload/sampleLoader';

describe('loadSampleYear', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads manifest and files and extracts goals/claims roles', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          profile: 'work',
          year: 2026,
          files: [
            { name: 'goals.md', author: 'Me', kind: 'journal', role: 'goals' },
            { name: 'brag.md', author: 'Me', kind: 'journal', role: 'claims' },
          ],
        }),
      })
      .mockResolvedValueOnce({ ok: true, text: async () => 'Goal 1' })
      .mockResolvedValueOnce({ ok: true, text: async () => 'Claim 1' });

    vi.stubGlobal('fetch', fetchMock);

    const sample = await loadSampleYear('work');
    expect(sample.files).toHaveLength(2);
    expect(sample.goalsText).toBe('Goal 1');
    expect(sample.claimsText).toBe('Claim 1');
  });

  it('throws when manifest is missing', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }));
    await expect(loadSampleYear('personal')).rejects.toThrow('No sample year available');
  });
});
