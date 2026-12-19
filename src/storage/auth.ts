import { get, set } from 'idb-keyval';
import { sha256Hex } from './hash';

export interface StoredUser {
  userId: string;
  passwordHash: string;
}

export interface AuthSession {
  userId: string;
}

const USERS_KEY = 'retroscope:users';

/** Load stored users map from IndexedDB (returns empty object if unavailable). */
async function loadUsers(): Promise<Record<string, StoredUser>> {
  if (typeof indexedDB === 'undefined') return {};
  const stored = await get<Record<string, StoredUser>>(USERS_KEY);
  return stored ?? {};
}

/** Hash a userId + password pair with SHA-256. */
export async function hashCredentials(userId: string, password: string): Promise<string> {
  return sha256Hex(`${userId.trim()}:${password}`);
}

/** Register a new user ID and password in IndexedDB and return the active session. */
export async function registerUser(userId: string, password: string): Promise<AuthSession> {
  const id = userId.trim();
  if (!id || password.length < 4) {
    throw new Error('Enter a user ID and a password of at least 4 characters.');
  }
  const users = await loadUsers();
  if (users[id]) {
    throw new Error('That user ID already exists. Sign in instead.');
  }
  const passwordHash = await hashCredentials(id, password);
  if (typeof indexedDB !== 'undefined') {
    await set(USERS_KEY, { ...users, [id]: { userId: id, passwordHash } });
  }
  return { userId: id };
}

/** Verify user ID and password against IndexedDB and return the active session. */
export async function loginUser(userId: string, password: string): Promise<AuthSession> {
  const id = userId.trim();
  if (!id || !password) {
    throw new Error('Enter both user ID and password.');
  }
  const users = await loadUsers();
  const existing = users[id];
  if (!existing) {
    throw new Error('Invalid user ID or password.');
  }
  const passwordHash = await hashCredentials(id, password);
  if (existing.passwordHash !== passwordHash) {
    throw new Error('Invalid user ID or password.');
  }
  return { userId: id };
}
