import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';

export async function savePortfolioExport(exportRecord) {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase values first.');
  }

  const docRef = await addDoc(collection(db, 'portfolioExports'), {
    ...exportRecord,
    exportDate: serverTimestamp(),
    downloadCount: 1,
  });

  return docRef.id;
}

export async function incrementPortfolioExport(exportId, downloadCount) {
  if (!db || !exportId) return;

  await updateDoc(doc(db, 'portfolioExports', exportId), {
    downloadCount,
    exportDate: serverTimestamp(),
  });
}

export async function listPortfolioExports(userId) {
  if (!db || !userId) {
    throw new Error('Portfolio exports are not available.');
  }

  const snapshot = await getDocs(
    query(collection(db, 'portfolioExports'), where('userId', '==', userId), orderBy('exportDate', 'desc')),
  );

  return snapshot.docs.map((exportDoc) => ({
    id: exportDoc.id,
    ...exportDoc.data(),
  }));
}

export async function listPortfolioExportsByPortfolio(portfolioId) {
  if (!db || !portfolioId) {
    throw new Error('Portfolio exports are not available.');
  }

  const snapshot = await getDocs(
    query(collection(db, 'portfolioExports'), where('portfolioId', '==', portfolioId), orderBy('exportDate', 'desc')),
  );

  return snapshot.docs.map((exportDoc) => ({
    id: exportDoc.id,
    ...exportDoc.data(),
  }));
}

export async function deletePortfolioExportsByPortfolio(portfolioId) {
  const exports = await listPortfolioExportsByPortfolio(portfolioId);
  await Promise.all(exports.map((exportRecord) => deleteDoc(doc(db, 'portfolioExports', exportRecord.id))));
}
