import { addDoc, collection, deleteDoc, doc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export async function savePortfolioDraft(draft) {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase values first.');
  }

  const docRef = await addDoc(collection(db, 'portfolioDrafts'), {
    ...draft,
    createdAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function updatePortfolioDraft(draftId, draft) {
  if (!db || !draftId) return;

  await updateDoc(doc(db, 'portfolioDrafts', draftId), draft);
}

export async function getPortfolioDraft(draftId) {
  if (!db || !draftId) {
    throw new Error('Portfolio draft is not available.');
  }

  const snapshot = await getDoc(doc(db, 'portfolioDrafts', draftId));

  if (!snapshot.exists()) {
    throw new Error('Portfolio draft was not found.');
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

export async function deletePortfolioDraft(draftId) {
  if (!db || !draftId) return;

  await deleteDoc(doc(db, 'portfolioDrafts', draftId));
}
