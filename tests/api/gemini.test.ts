import { describe, expect, it, vi } from 'vitest';
import { handleRequest, type AiClient, type HandleDeps } from '../../api/gemini';

function makeDeps(overrides: Partial<HandleDeps> = {}): HandleDeps {
  const ai: AiClient = {
    generateContent: vi.fn().mockResolvedValue({ text: '{"title":"Story","markdown":"Hello"}' }),
    generateContentStream: vi.fn(),
  };
  return {
    ai,
    primaryModel: 'gemini-2.5-flash',
    fallbackModel: 'gemini-2.0-flash',
    allowedOrigins: 'https://retroscope-sigma.vercel.app',
    rateLimiter: new Map(),
    now: () => 1_000_000,
    ...overrides,
  };
}

const baseInput = {
  method: 'POST',
  contentType: 'application/json',
  origin: 'https://retroscope-sigma.vercel.app',
  ip: '1.2.3.4',
  body: { task: 'story', prompt: 'Write a story', schemaName: 'story' },
};

describe('api/gemini handleRequest', () => {
  it('returns 405 for non-POST requests', async () => {
    const res = await handleRequest({ ...baseInput, method: 'GET' }, makeDeps());
    expect(res.status).toBe(405);
  });

  it('returns 415 when content-type is not application/json', async () => {
    const res = await handleRequest({ ...baseInput, contentType: 'text/plain' }, makeDeps());
    expect(res.status).toBe(415);
  });

  it('returns 403 when origin is not in ALLOWED_ORIGINS', async () => {
    const res = await handleRequest({ ...baseInput, origin: 'https://evil.example' }, makeDeps());
    expect(res.status).toBe(403);
  });

  it('returns 400 on invalid or extra body fields', async () => {
    const res = await handleRequest(
      { ...baseInput, body: { task: 'story', prompt: 'hi', extra: true } },
      makeDeps(),
    );
    expect(res.status).toBe(400);
  });

  it('returns 429 after 20 requests per minute from the same IP', async () => {
    const deps = makeDeps();
    for (let i = 0; i < 20; i++) {
      const ok = await handleRequest(baseInput, deps);
      expect(ok.status).toBe(200);
    }
    const blocked = await handleRequest(baseInput, deps);
    expect(blocked.status).toBe(429);
  });

  it('returns 200 with MODEL_PRIMARY and falls back to MODEL_FALLBACK on error', async () => {
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(new Error('upstream 500'))
      .mockResolvedValueOnce({ text: '{"title":"Fallback","markdown":"Ok"}' });

    const deps = makeDeps({
      ai: { generateContent, generateContentStream: vi.fn() },
    });

    const res = await handleRequest(baseInput, deps);
    expect(res.status).toBe(200);
    if ('json' in res && 'model' in res.json) {
      expect(res.json.model).toBe('gemini-2.0-flash');
      expect(res.json.text).toContain('Fallback');
    } else {
      throw new Error('Expected JSON response');
    }
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it('streams text chunks when stream is true and no schemaName is set', async () => {
    async function* fakeStream() {
      yield { text: 'Hello ' };
      yield { text: 'world' };
    }
    const deps = makeDeps({
      ai: {
        generateContent: vi.fn(),
        generateContentStream: vi.fn().mockResolvedValue(fakeStream()),
      },
    });

    const res = await handleRequest(
      { ...baseInput, body: { task: 'ask', prompt: 'Why?', stream: true } },
      deps,
    );
    expect(res.status).toBe(200);
    if ('stream' in res) {
      let collected = '';
      for await (const chunk of res.stream) collected += chunk;
      expect(collected).toBe('Hello world');
    } else {
      throw new Error('Expected stream response');
    }
  });

  it('falls back to the next model when the requested one is not found', async () => {
    const err404 = Object.assign(new Error('Not found'), { status: 404 });
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(err404)
      .mockResolvedValueOnce({ text: '{"title":"Ok","markdown":"Done"}' });
    const res = await handleRequest(
      baseInput,
      makeDeps({ primaryModel: 'gemini-made-up', ai: { generateContent, generateContentStream: vi.fn() } }),
    );
    expect(res.status).toBe(200);
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(generateContent.mock.calls[1][0].model).toBe('gemini-2.0-flash');
    expect('json' in res && res.json).toMatchObject({ model: 'gemini-2.0-flash', requestedModel: 'gemini-made-up' });
  });

  it('walks the whole chain and returns 404 only when every model is missing', async () => {
    const err404 = Object.assign(new Error('Not found'), { status: 404 });
    const generateContent = vi.fn().mockRejectedValue(err404);
    const logs: unknown[] = [];
    const res = await handleRequest(
      baseInput,
      makeDeps({
        extraModels: ['gemini-2.0-flash', 'gemini-flash-latest'],
        ai: { generateContent, generateContentStream: vi.fn() },
        log: (e) => logs.push(e),
      }),
    );
    expect(res.status).toBe(404);
    // Duplicates are removed: 2.5-flash, 2.0-flash, flash-latest.
    expect(generateContent).toHaveBeenCalledTimes(3);
    expect(logs).toHaveLength(3);
  });

  it('does not try other models when the API key is rejected', async () => {
    const err401 = Object.assign(new Error('Unauthorized'), { status: 401 });
    const generateContent = vi.fn().mockRejectedValue(err401);
    const res = await handleRequest(
      baseInput,
      makeDeps({ extraModels: ['gemini-flash-latest'], ai: { generateContent, generateContentStream: vi.fn() } }),
    );
    expect(res.status).toBe(401);
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it('retries on 503 and TimeoutError using fallback model', async () => {
    const err503 = Object.assign(new Error('Unavailable'), { status: 503 });
    const timeoutErr = new DOMException('Timed out', 'TimeoutError');
    const generateContent = vi
      .fn()
      .mockRejectedValueOnce(err503)
      .mockResolvedValueOnce({ text: '{"title":"Ok","markdown":"Done"}' })
      .mockRejectedValueOnce(timeoutErr)
      .mockRejectedValueOnce(timeoutErr);

    const deps = makeDeps({ ai: { generateContent, generateContentStream: vi.fn() } });
    const ok = await handleRequest(baseInput, deps);
    expect(ok.status).toBe(200);

    const timedOut = await handleRequest(baseInput, deps);
    expect(timedOut.status).toBe(504);
  });
});
