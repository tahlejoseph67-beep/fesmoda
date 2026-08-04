import { db } from './firebase';
import { collection, doc, setDoc, getDoc, getDocs, deleteDoc, query, where } from 'firebase/firestore';

export const seedDatabase = async () => {
  try {
    // 1. Ensure global settings exist without modifying or deleting existing candidates
    const settingsRef = doc(db, 'settings', 'global');
    const settingsSnap = await getDoc(settingsRef);

    if (!settingsSnap.exists()) {
      await setDoc(settingsRef, {
        fedaPayPublicKey: 'pk_live_-9ClDkHInRpkErYZyJn9tclV',
        fedaPaySecretKey: 'sk_live_7o_39f91q0oN5szZf5tHVDn7',
        votePrice: 100,
        isVotingEnabled: true,
        voteGoal: 2000
      });
      console.log('Global settings initialized.');
    }
  } catch (error) {
    console.warn('Seed database initialization notice:', error);
  }
};

