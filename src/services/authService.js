import {
  browserLocalPersistence,
  onAuthStateChanged,
  setPersistence,
  signInAnonymously,
  signOut,
} from 'firebase/auth';
import { auth, hasFirebaseConfig } from './firebase';

export const authReady = hasFirebaseConfig && !!auth;

const LOCAL_ACCOUNT_KEY = 'aerohunter_local_account_v1';

const normalizeUsername = (username) => String(username || '').trim().toLowerCase();

const readLocalAccount = () => {
  try {
    const raw = localStorage.getItem(LOCAL_ACCOUNT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeLocalAccount = (account) => {
  localStorage.setItem(LOCAL_ACCOUNT_KEY, JSON.stringify(account));
};

const hashPassword = async (password) => {
  const value = String(password || '');
  if (value.length < 6) throw new Error('Password must be at least 6 characters');

  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure crypto is not available in this browser');
  }

  const bytes = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
};

export const getStoredUsername = () => readLocalAccount()?.username || '';

export const ensurePersistentAuth = async () => {
  if (!authReady) return;
  await setPersistence(auth, browserLocalPersistence);
};

export const subscribeAuth = (callback) => {
  if (!authReady) {
    callback(null);
    return () => {};
  }
  return onAuthStateChanged(auth, callback);
};

export const signUpWithUsername = async (username, password) => {
  if (!authReady) throw new Error('Firebase auth is not configured');

  const normalized = normalizeUsername(username);
  if (!normalized) throw new Error('Username is required');

  const passwordHash = await hashPassword(password);
  const existing = readLocalAccount();
  if (existing && existing.usernameLower !== normalized) {
    throw new Error('This browser already has a different local account');
  }

  writeLocalAccount({
    username: String(username).trim(),
    usernameLower: normalized,
    passwordHash,
    updatedAt: new Date().toISOString(),
  });

  if (auth.currentUser) {
    return auth.currentUser;
  }

  const creds = await signInAnonymously(auth);
  return creds.user;
};

export const signInWithUsername = async (username, password) => {
  if (!authReady) throw new Error('Firebase auth is not configured');

  const normalized = normalizeUsername(username);
  if (!normalized) throw new Error('Username is required');

  const existing = readLocalAccount();
  if (!existing) {
    throw new Error('No account found on this browser. Use Sign Up first.');
  }

  const passwordHash = await hashPassword(password);
  if (existing.usernameLower !== normalized || existing.passwordHash !== passwordHash) {
    throw new Error('Invalid username or password');
  }

  if (auth.currentUser) {
    return auth.currentUser;
  }

  const creds = await signInAnonymously(auth);
  return creds.user;
};

export const signInGuest = async () => {
  if (!authReady) throw new Error('Firebase auth is not configured');
  if (auth.currentUser) {
    return auth.currentUser;
  }

  const creds = await signInAnonymously(auth);
  return creds.user;
};

export const signOutUser = async () => {
  if (!authReady) return;
  await signOut(auth);
};
