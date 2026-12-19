import { afterEach, describe, expect, it, vi } from 'vitest';
import { callAi, mapHttpError } from '../../../src/ai/client';

describe('src/ai/client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('maps HTTP status codes to friendly messages', () => {
    expect(mapHttpError(429)).toContain('Too many requests');
    expect(mapHttpError(403)).toContain('origin policy');
    expect(mapHttpError(503)).toContain('Settings');
    expect(mapHttpError(502)).toContain('Demo mode');
  });

  it('parses zod-validated schema responses from /api/gemini', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          text: JSON.stringify({ title: '2026 Story', markdown: 'It was a good year.' }),
          model: 'gemini-2.5-flash',
        }),
      }),
    );

    const result = await callAi('story', 'Tell my story', 'story');
    expect(result).toEqual({ title: '2026 Story', markdown: 'It was a good year.' });
  });

  it('throws friendly error when fetch returns 429', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({ error: 'Rate limit' }),
      }),
    );

    await expect(callAi('ask', 'Why was May hard?')).rejects.toThrow('Too many requests');
  });
});
