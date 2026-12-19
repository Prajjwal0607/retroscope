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

  it('does not retry on 404 and returns 404 model error', async () => {
    const err404 = Object.assign(new Error('Not found'), { status: 404 });
    const generateContent = vi.fn().mockRejectedValue(err404);
    const logs: unknown[] = [];
    const res = await handleRequest(
      baseInput,
      makeDeps({ ai: { generateContent, generateContentStream: vi.fn() }, log: (e) => logs.push(e) }),
    );
    expect(res.status).toBe(404);
    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(logs).toHaveLength(1);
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
