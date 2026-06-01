import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';

export async function saveGeneratedPortfolio(portfolio) {
  if (!db) {
    throw new Error('Firestore is not configured. Add your Firebase values first.');
  }

  const docRef = await addDoc(collection(db, 'generatedPortfolios'), {
    ...portfolio,
    status: 'Draft',
    visibility: 'private',
    viewCount: 0,
    uniqueVisitorCount: 0,
    downloadCount: 0,
    shareCount: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
}

export async function getGeneratedPortfolio(portfolioId) {
  if (!db || !portfolioId) {
    throw new Error('Generated portfolio is not available.');
  }

  const snapshot = await getDoc(doc(db, 'generatedPortfolios', portfolioId));

  if (!snapshot.exists()) {
    throw new Error('Generated portfolio was not found.');
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

export async function updateGeneratedPortfolio(portfolioId, portfolio) {
  if (!db || !portfolioId) {
    throw new Error('Generated portfolio is not available.');
  }

  await updateDoc(doc(db, 'generatedPortfolios', portfolioId), {
    ...portfolio,
    updatedAt: serverTimestamp(),
  });
}

export async function listGeneratedPortfolios(userId) {
  if (!db || !userId) {
    throw new Error('Generated portfolios are not available.');
  }

  const snapshot = await getDocs(
    query(collection(db, 'generatedPortfolios'), where('userId', '==', userId), orderBy('createdAt', 'desc')),
  );

  return snapshot.docs.map((portfolioDoc) => ({
    id: portfolioDoc.id,
    ...portfolioDoc.data(),
  }));
}

export async function deleteGeneratedPortfolio(portfolioId) {
  if (!db || !portfolioId) {
    throw new Error('Generated portfolio is not available.');
  }

  await deleteDoc(doc(db, 'generatedPortfolios', portfolioId));
}

export async function incrementGeneratedPortfolioMetric(portfolioId, field) {
  if (!db || !portfolioId || !['downloadCount', 'shareCount', 'viewCount'].includes(field)) return;

  await updateDoc(doc(db, 'generatedPortfolios', portfolioId), {
    [field]: increment(1),
  });
}
