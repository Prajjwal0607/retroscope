import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAVE_DEBOUNCE_MS } from '../../../src/config';
import { usePersistentState } from '../../../src/storage/usePersistentState';

const mockGet = vi.fn();
const mockSet = vi.fn();

vi.mock('idb-keyval', () => ({
  get: (...args: unknown[]) => mockGet(...args),
  set: (...args: unknown[]) => mockSet(...args),
}));

describe('usePersistentState', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('indexedDB', {});
    mockGet.mockResolvedValue(undefined);
    mockSet.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('surfaces a clear message when IndexedDB throws QuotaExceededError', async () => {
    const quotaError = new DOMException('Quota exceeded', 'QuotaExceededError');
    mockSet.mockRejectedValue(quotaError);

    const { result } = renderHook(() => usePersistentState('test-key', 'init'));
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current[2].ready).toBe(true);

    act(() => {
      result.current[1]('updated');
    });

    await act(async () => {
      vi.advanceTimersByTime(SAVE_DEBOUNCE_MS + 10);
      await Promise.resolve();
    });

    expect(result.current[2].saveError).toContain('Storage quota exceeded');
  });
});
