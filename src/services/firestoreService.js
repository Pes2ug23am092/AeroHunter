import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db, hasFirebaseConfig } from './firebase';

const collectionName = 'aerohunter';

export const loadPlayerState = async (playerId) => {
  if (!hasFirebaseConfig || !db || !playerId) return null;
  const ref = doc(db, collectionName, playerId);
  const snap = await getDoc(ref);
  return snap.exists() ? snap.data() : null;
};

export const savePlayerState = async (state, playerId) => {
  if (!hasFirebaseConfig || !db || !playerId) return;

  console.log("Saving spots:", state.spots);
console.log("Spot count:", state.spots.length);

  const ref = doc(db, collectionName, playerId);
  await setDoc(ref, state, { merge: true });
};

export const firebaseReady = hasFirebaseConfig;
