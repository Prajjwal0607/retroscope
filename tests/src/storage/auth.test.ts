import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loginUser, registerUser } from '../../../src/storage/auth';

const store = new Map<string, unknown>();

vi.mock('idb-keyval', () => ({
  get: async (key: string) => store.get(key),
  set: async (key: string, val: unknown) => {
    store.set(key, val);
  },
}));

describe('auth helpers', () => {
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('indexedDB', {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('registers a user with hashed password and logs them in', async () => {
    const created = await registerUser('alex', 'secret123');
    expect(created).toEqual({ userId: 'alex' });

    const loggedIn = await loginUser('alex', 'secret123');
    expect(loggedIn).toEqual({ userId: 'alex' });

    await expect(loginUser('alex', 'wrong')).rejects.toThrow('Invalid user ID or password.');
    await expect(registerUser('alex', 'other123')).rejects.toThrow('already exists');
  });
});
