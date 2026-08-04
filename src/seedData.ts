import { db } from './firebase';
import { collection, doc, setDoc, getDoc, getDocs, deleteDoc, query, where } from 'firebase/firestore';

export const seedDatabase = async () => {
  try {
    // 1. Ensure global settings exist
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

    // 2. Clean up any leftover demo candidates automatically if present (Amina, Marc, Sonia)
    const candidatesRef = collection(db, 'candidates');
    const demoEmails = ['amina@example.com', 'marc@example.com', 'sonia@example.com'];
    for (const demoEmail of demoEmails) {
      const q = query(candidatesRef, where('email', '==', demoEmail));
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await deleteDoc(doc(db, 'candidates', d.id));
        console.log(`Cleaned up demo candidate: ${d.data().name} (${d.id})`);
      }
    }
  } catch (error) {
    console.warn('Seed database initialization notice:', error);
  }
};

