import type { AuthUser } from '../types';
import { sanitizeTextInput } from './sanitizer';

const ACCOUNTS_KEY = 'yira_accounts_v1';
const ACTIVE_USER_KEY = 'yira_active_user_v1';
const PBKDF2_ITERATIONS = 100000;

interface StoredAccount {
  id: string;
  name: string;
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

export interface AuthResult {
  ok: boolean;
  user?: AuthUser;
  error?: string;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSalt(): string {
  const arr = new Uint8Array(16);
  globalThis.crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

/**
 * Constant-time string comparison to avoid timing side-channels when verifying digests.
 */
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Derives a salted PBKDF2-HMAC-SHA256 key digest (100,000 iterations) via Web Crypto
 * so plaintext passwords are never stored.
 */
export async function hashPasswordWithSalt(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const derivedBits = await globalThis.crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function readStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

function writeStoredAccounts(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors
  }
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/**
 * Registers a local workspace account with PBKDF2 salted password hashing.
 */
export async function registerAccount(name: string, email: string, password: string): Promise<AuthResult> {
  const cleanName = sanitizeTextInput(name).slice(0, 60);
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }
  if (!isValidEmail(cleanEmail)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }

  const accounts = readStoredAccounts();
  if (accounts.some((acc) => acc.email === cleanEmail)) {
    return { ok: false, error: 'An account with this email already exists. Please sign in.' };
  }

  const salt = generateSalt();
  const passwordHash = await hashPasswordWithSalt(password, salt);
  const account: StoredAccount = {
    id: `usr-${Date.now().toString(36)}`,
    name: cleanName,
    email: cleanEmail,
    salt,
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  writeStoredAccounts([...accounts, account]);
  const user: AuthUser = { id: account.id, name: account.name, email: account.email };
  setActiveUserSession(user);
  return { ok: true, user };
}

/**
 * Authenticates an existing local workspace account using constant-time digest comparison.
 */
export async function authenticateAccount(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  if (!isValidEmail(cleanEmail) || !password) {
    return { ok: false, error: 'Enter a valid email and password.' };
  }

  const accounts = readStoredAccounts();
  const match = accounts.find((acc) => acc.email === cleanEmail);
  if (!match) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const computedHash = await hashPasswordWithSalt(password, match.salt);
  if (!timingSafeEqualHex(computedHash, match.passwordHash)) {
    return { ok: false, error: 'Invalid email or password.' };
  }

  const user: AuthUser = { id: match.id, name: match.name, email: match.email };
  setActiveUserSession(user);
  return { ok: true, user };
}

/**
 * Signs into the instant Demo Analyst workspace without requiring registration.
 */
export function loginDemoAccount(): AuthUser {
  const demoUser: AuthUser = {
    id: 'demo-analyst',
    name: 'Demo Analyst',
    email: 'demo@promptwars.local',
    isDemo: true,
  };
  setActiveUserSession(demoUser);
  return demoUser;
}

export function setActiveUserSession(user: AuthUser | null): void {
  try {
    if (user) {
      localStorage.setItem(ACTIVE_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(ACTIVE_USER_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getActiveUserSession(): AuthUser | null {
  try {
    const raw = localStorage.getItem(ACTIVE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    if (parsed && typeof parsed.id === 'string' && typeof parsed.email === 'string') {
      return {
        id: parsed.id,
        name: typeof parsed.name === 'string' ? parsed.name : 'Analyst',
        email: parsed.email,
        isDemo: Boolean(parsed.isDemo),
      };
    }
  } catch {
    // Ignore malformed session
  }
  return null;
}

/**
 * Returns the per-user isolated localStorage key so separate accounts never mix data.
 */
export function getWorkspaceStorageKey(user: AuthUser | null): string {
  if (!user || user.isDemo) {
    return 'yira_workspace_v1';
  }
  return `yira_workspace_v1_${user.id}`;
}
