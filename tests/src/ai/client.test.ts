import { afterEach, describe, expect, it, vi } from 'vitest';
import { callAi, mapHttpError, streamAi } from '../../../src/ai/client';

const mockGet = vi.fn();
const mockSet = vi.fn();

vi.mock('idb-keyval', () => ({
  get: (...args: unknown[]) => mockGet(...args),
  set: (...args: unknown[]) => mockSet(...args),
}));

describe('src/ai/client', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('maps HTTP status codes to friendly messages', () => {
    expect(mapHttpError(429)).toContain('Quota exceeded');
    expect(mapHttpError(403)).toContain('origin policy');
    expect(mapHttpError(404, 'No available Gemini model could be reached.')).toContain('Model not available');
    expect(mapHttpError(404)).toContain('AI server not found');
    expect(mapHttpError(503)).toContain('Settings');
    expect(mapHttpError(504)).toContain('Timeout');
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

    await expect(callAi('ask', 'Why was May hard?')).rejects.toThrow('Quota exceeded');
  });

  it('returns cached IndexedDB response without calling fetch', async () => {
    vi.stubGlobal('indexedDB', {});
    mockGet.mockImplementation(async (key: string) =>
      key.startsWith('ai:') ? { title: 'Cached', markdown: 'From cache' } : undefined,
    );
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);

    const res = await callAi('story', 'Tell my story', 'story');
    expect(res).toEqual({ title: 'Cached', markdown: 'From cache' });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('streams chunks via streamAi', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('Part 1 '));
        controller.enqueue(encoder.encode('Part 2'));
        controller.close();
      },
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, body: stream }));

    const chunks: string[] = [];
    const full = await streamAi('ask', 'Why?', (c) => chunks.push(c));
    expect(full).toBe('Part 1 Part 2');
    expect(chunks).toEqual(['Part 1 ', 'Part 2']);
  });
});
