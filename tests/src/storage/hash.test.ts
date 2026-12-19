import { describe, expect, it } from 'vitest';
import { sha256Hex } from '../../../src/storage/hash';

describe('sha256Hex', () => {
  it('returns deterministic 64-char hex digest', async () => {
    const hash = await sha256Hex('retroscope');
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(await sha256Hex('retroscope')).toBe(hash);
    expect(await sha256Hex('other')).not.toBe(hash);
  });
});
