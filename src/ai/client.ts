import { get, set } from 'idb-keyval';
import { ZOD_SCHEMAS, type SchemaName, type SchemaOutputMap } from '../../shared/schemas';
import type { TaskName } from '../../shared/tasks';
import { sha256Hex } from '../storage/hash';
import type { UserSettings } from '../types';

/** Map HTTP status codes from /api/gemini to friendly user-facing messages. */
export function mapHttpError(status: number, serverError?: string): string {
  switch (status) {
    case 400:
      return 'The request was invalid or too large. Try fewer files.';
    case 401:
      return 'Key error: API key was rejected or invalid. Check Settings.';
    case 403:
      return 'Request blocked by origin policy.';
    case 404:
      // The proxy always sends a JSON error. An empty 404 means /api/gemini itself is missing.
      if (!serverError) {
        return 'AI server not found: /api/gemini is not running here. Start the app with \'npm run dev\' or \'vercel dev\', or use Demo mode.';
      }
      return 'Model not available: none of the Gemini models could be reached with this key. Set Preferred Model to Default in Settings, or use Demo mode.';
    case 415:
      return 'Unsupported request format.';
    case 429:
      return 'Quota exceeded: too many requests. Wait a minute and retry.';
    case 503:
      return 'Key missing: no API key is configured. Add one in Settings or use Demo mode.';
    case 504:
      return 'Timeout: AI request took too long. Retry or use Demo mode.';
    case 502:
      return 'AI service is temporarily unavailable. Try again or use Demo mode.';
    default:
      return serverError || `AI request failed (${status}).`;
  }
}

import { MODEL_FALLBACK_EVENT, type ModelFallbackDetail } from './events';

export { MODEL_FALLBACK_EVENT, type ModelFallbackDetail };

/** Read optional user API key and model from IndexedDB settings. */
async function getOptionalHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (typeof indexedDB === 'undefined') return headers;
  try {
    const settings = await get<UserSettings>('retroscope:settings');
    if (settings?.apiKey) headers['x-gemini-key'] = settings.apiKey;
    if (settings?.model) headers['x-gemini-model'] = settings.model;
  } catch {
    // Ignore storage read errors and fall back to server defaults.
  }
  return headers;
}

/** Call /api/gemini with IndexedDB caching and optional zod schema validation. */
export async function callAi<K extends SchemaName>(
  task: TaskName,
  prompt: string,
  schemaName: K,
): Promise<SchemaOutputMap[K]>;
export async function callAi(task: TaskName, prompt: string): Promise<string>;
export async function callAi<K extends SchemaName>(
  task: TaskName,
  prompt: string,
  schemaName?: K,
): Promise<SchemaOutputMap[K] | string> {
  const cacheKey = `ai:${await sha256Hex(`${task}:${schemaName ?? ''}:${prompt}`)}`;
  if (typeof indexedDB !== 'undefined') {
    const cached = await get<SchemaOutputMap[K] | string>(cacheKey).catch(() => undefined);
    if (cached !== undefined) return cached;
  }

  const headers = await getOptionalHeaders();
  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers,
    body: JSON.stringify({ task, prompt, ...(schemaName ? { schemaName } : {}) }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    text?: string;
    error?: string;
    model?: string;
    requestedModel?: string;
  };
  if (!res.ok) {
    throw new Error(mapHttpError(res.status, payload.error));
  }
  if (payload.requestedModel && payload.model && typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<ModelFallbackDetail>(MODEL_FALLBACK_EVENT, {
        detail: { requestedModel: payload.requestedModel, usedModel: payload.model },
      }),
    );
  }

  const rawText = payload.text ?? '';
  const result = schemaName
    ? ZOD_SCHEMAS[schemaName].parse(JSON.parse(rawText))
    : rawText;

  if (typeof indexedDB !== 'undefined') {
    await set(cacheKey, result).catch(() => undefined);
  }
  return result as SchemaOutputMap[K] | string;
}

/** Stream plain-text chunks from /api/gemini for chat tasks. */
export async function streamAi(
  task: TaskName,
  prompt: string,
  onChunk: (chunk: string) => void,
): Promise<string> {
  const headers = await getOptionalHeaders();
  const res = await fetch('/api/gemini', {
    method: 'POST',
    headers,
    body: JSON.stringify({ task, prompt, stream: true }),
  });

  if (!res.ok) {
    const payload = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(mapHttpError(res.status, payload.error));
  }

  if (!res.body) {
    const text = await res.text();
    if (text) onChunk(text);
    return text;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const chunk = decoder.decode(value, { stream: true });
    if (chunk) {
      full += chunk;
      onChunk(chunk);
    }
  }
  return full;
}
