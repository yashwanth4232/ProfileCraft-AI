import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebase';

export async function savePortfolioAnalysis(portfolioId, analysis) {
  if (!db || !portfolioId) {
    throw new Error('Portfolio analysis storage is not available.');
  }

  const updates = {
    portfolioScore: analysis.portfolioScore || 0,
    atsScore: analysis.atsScore || 0,
    roleMatchScore: analysis.roleMatchScore || 0,
    recommendations: analysis.recommendations || [],
    advisorAnalysis: analysis,
    analysisDate: serverTimestamp(),
  };

  await updateDoc(doc(db, 'generatedPortfolios', portfolioId), updates);

  return {
    ...updates,
    analysisDate: new Date().toISOString(),
  };
}
