import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  authenticateAccount,
  getActiveUserSession,
  getWorkspaceStorageKey,
  hashPasswordWithSalt,
  loginDemoAccount,
  registerAccount,
  setActiveUserSession,
} from '../src/utils/auth';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('auth & isolated workspace system', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('hashes passwords with per-user salt instead of storing plaintext', async () => {
    const h1 = await hashPasswordWithSalt('secret123', 'saltA');
    const h2 = await hashPasswordWithSalt('secret123', 'saltB');
    expect(h1).not.toBe('secret123');
    expect(h1).not.toBe(h2);
    expect(h1.length).toBe(64);
  });

  it('registers, authenticates, rejects wrong passwords, and isolates workspace keys', async () => {
    const storage = createMemoryStorage();
    vi.stubGlobal('localStorage', storage);

    const reg = await registerAccount('Alex Rivera', 'alex@example.com', 'pass1234');
    expect(reg.ok).toBe(true);
    expect(reg.user?.email).toBe('alex@example.com');

    // Plaintext password must never appear in stored account record
    expect(storage.getItem('yira_accounts_v1')).not.toContain('pass1234');

    const badLogin = await authenticateAccount('alex@example.com', 'wrongpass');
    expect(badLogin.ok).toBe(false);

    const goodLogin = await authenticateAccount('alex@example.com', 'pass1234');
    expect(goodLogin.ok).toBe(true);

    const userKey = getWorkspaceStorageKey(goodLogin.user!);
    const demoUser = loginDemoAccount();
    const demoKey = getWorkspaceStorageKey(demoUser);
    expect(userKey).not.toBe(demoKey);

    setActiveUserSession(null);
    expect(getActiveUserSession()).toBeNull();
  });
});
