import {
  addDoc,
  collection,
  doc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { portfolioName } from '../utils/formatters';

function searchableText(portfolio) {
  const data = portfolio.portfolioData || {};
  const draft = portfolio.sourceDraft || {};
  return [
    portfolioName(portfolio),
    data.hero?.headline,
    data.professionalSummary,
    data.about?.content,
    ...(data.skills || []).flatMap((skill) => [skill.name, skill.category, skill.level]),
    ...(data.projects || []).flatMap((project) => [
      project.title,
      project.description,
      project.impact,
      ...(project.technologies || []),
    ]),
    ...(data.certifications || []).flatMap((item) => [item.name, item.issuer, item.summary]),
    ...(data.education || []).flatMap((item) => [item.degree, item.institution, item.summary]),
    ...(data.experience || []).flatMap((item) => [item.role, item.company, item.summary]),
    draft.resumeText,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export async function upsertRecruiterProfile(user) {
  if (!db || !user) return;

  await setDoc(
    doc(db, 'recruiters', user.uid),
    {
      uid: user.uid,
      displayName: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function searchPublicPortfolios(searchTerm) {
  if (!db) {
    throw new Error('Portfolio search is not available.');
  }

  const snapshot = await getDocs(
    query(collection(db, 'generatedPortfolios'), where('visibility', '==', 'public')),
  );
  const portfolios = snapshot.docs.map((portfolioDoc) => ({
    id: portfolioDoc.id,
    ...portfolioDoc.data(),
  }));
  const terms = searchTerm
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  if (!terms.length) return portfolios;

  return portfolios.filter((portfolio) => {
    const haystack = searchableText(portfolio);
    return terms.every((term) => haystack.includes(term));
  });
}

export async function recordRecruiterSearch(user, searchTerm, resultPortfolios) {
  if (!db || !user || !searchTerm.trim()) return;

  await addDoc(collection(db, 'recruiterSearches'), {
    recruiterId: user.uid,
    recruiterEmail: user.email,
    searchTerm,
    resultCount: resultPortfolios.length,
    resultPortfolioIds: resultPortfolios.map((portfolio) => portfolio.id),
    createdAt: serverTimestamp(),
  });

  await Promise.all(
    resultPortfolios.map((portfolio) =>
      updateDoc(doc(db, 'generatedPortfolios', portfolio.id), {
        recruiterSearchCount: increment(1),
      }),
    ),
  );
}

export async function recordRecruiterPortfolioView(portfolioId) {
  if (!db || !portfolioId) return;

  await updateDoc(doc(db, 'generatedPortfolios', portfolioId), {
    recruiterViewCount: increment(1),
  });
}

export async function saveCandidateToShortlist(user, portfolio, shortlistName = 'Default Shortlist') {
  if (!db || !user || !portfolio?.id) {
    throw new Error('Candidate shortlist is not available.');
  }

  const record = {
    recruiterId: user.uid,
    recruiterEmail: user.email,
    shortlistName,
    portfolioId: portfolio.id,
    candidateName: portfolioName(portfolio),
    candidateEmail: portfolio.portfolioData?.contact?.email || '',
    linkedIn: portfolio.portfolioData?.contact?.linkedIn || portfolio.socialLinks?.linkedIn || '',
    portfolioUrl: portfolio.publishedUrl || `/p/${portfolio.slug || portfolio.id}`,
    savedAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'shortlists'), record);
  await updateDoc(doc(db, 'generatedPortfolios', portfolio.id), {
    candidateSaveCount: increment(1),
  });

  return {
    id: docRef.id,
    ...record,
    savedAt: new Date().toISOString(),
  };
}

export async function listSavedCandidates(userId) {
  if (!db || !userId) return [];

  const snapshot = await getDocs(query(collection(db, 'shortlists'), where('recruiterId', '==', userId)));
  return snapshot.docs.map((shortlistDoc) => ({
    id: shortlistDoc.id,
    ...shortlistDoc.data(),
  }));
}

export async function saveJobMatch(user, portfolio, jobDescription, match) {
  if (!db || !user || !portfolio?.id) {
    throw new Error('Job match storage is not available.');
  }

  const record = {
    recruiterId: user.uid,
    recruiterEmail: user.email,
    portfolioId: portfolio.id,
    candidateName: portfolioName(portfolio),
    jobDescription,
    match,
    matchScore: match.matchScore || 0,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'jobMatches'), record);
  return {
    id: docRef.id,
    ...record,
    createdAt: new Date().toISOString(),
  };
}

export async function listJobMatches(userId) {
  if (!db || !userId) return [];

  const snapshot = await getDocs(query(collection(db, 'jobMatches'), where('recruiterId', '==', userId)));
  return snapshot.docs.map((matchDoc) => ({
    id: matchDoc.id,
    ...matchDoc.data(),
  }));
}
