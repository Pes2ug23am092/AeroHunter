import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, hasFirebaseConfig } from './firebase';

export const authReady = hasFirebaseConfig && !!auth;

const usernameToEmail = (username) => `${String(username || '').trim().toLowerCase()}@aerohunter.local`;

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
  const email = usernameToEmail(username);
  const creds = await createUserWithEmailAndPassword(auth, email, password);
  return creds.user;
};

export const signInWithUsername = async (username, password) => {
  if (!authReady) throw new Error('Firebase auth is not configured');
  const email = usernameToEmail(username);
  const creds = await signInWithEmailAndPassword(auth, email, password);
  return creds.user;
};

export const signInGuest = async () => {
  if (!authReady) throw new Error('Firebase auth is not configured');
  const creds = await signInAnonymously(auth);
  return creds.user;
};

export const signOutUser = async () => {
  if (!authReady) return;
  await signOut(auth);
};
