import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { portfolioName } from '../utils/formatters';

export const VISIBILITY_OPTIONS = ['public', 'private', 'unlisted'];

export function slugify(value) {
  return (value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function defaultPortfolioSlug(portfolio) {
  return slugify(portfolioName(portfolio)) || portfolio.id;
}

export function publicPortfolioUrl(slug) {
  const origin = window.location.origin.includes('localhost') ? 'https://profilecraft.ai' : window.location.origin;
  return `${origin}/p/${slug}`;
}

export async function isSlugAvailable(slug, portfolioId) {
  if (!db || !slug) return false;

  const snapshot = await getDocs(
    query(
      collection(db, 'generatedPortfolios'),
      where('slug', '==', slug),
      where('visibility', 'in', ['public', 'unlisted']),
    ),
  );
  return snapshot.docs.every((portfolioDoc) => portfolioDoc.id === portfolioId);
}

export async function getPublishedPortfolio(slugOrId) {
  if (!db || !slugOrId) {
    throw new Error('Published portfolio is not available.');
  }

  const bySlug = await getDocs(
    query(
      collection(db, 'generatedPortfolios'),
      where('slug', '==', slugOrId),
      where('visibility', 'in', ['public', 'unlisted']),
    ),
  );

  if (!bySlug.empty) {
    const portfolioDoc = bySlug.docs[0];
    return {
      id: portfolioDoc.id,
      ...portfolioDoc.data(),
    };
  }

  const byId = await getDoc(doc(db, 'generatedPortfolios', slugOrId));

  if (!byId.exists()) {
    throw new Error('Published portfolio was not found.');
  }

  return {
    id: byId.id,
    ...byId.data(),
  };
}

export async function publishPortfolio(portfolio, slugValue, visibility) {
  if (!db || !portfolio?.id) {
    throw new Error('Portfolio publishing is not available.');
  }

  const slug = slugify(slugValue) || portfolio.id;
  const normalizedVisibility = VISIBILITY_OPTIONS.includes(visibility) ? visibility : 'public';
  const available = await isSlugAvailable(slug, portfolio.id);

  if (!available) {
    throw new Error('This URL slug is already taken.');
  }

  const publishedUrl = publicPortfolioUrl(slug);
  const updates = {
    publishedUrl,
    slug,
    visibility: normalizedVisibility,
    status: normalizedVisibility === 'private' ? 'Private' : 'Published',
    lastPublishedAt: serverTimestamp(),
    publishedPortfolioData: portfolio.portfolioData,
    publishedGeneratedContent: portfolio.generatedContent,
    publishedTheme: portfolio.theme,
    viewCount: portfolio.viewCount || 0,
    downloadCount: portfolio.downloadCount || 0,
    shareCount: portfolio.shareCount || 0,
    uniqueVisitorCount: portfolio.uniqueVisitorCount || 0,
  };

  await updateDoc(doc(db, 'generatedPortfolios', portfolio.id), updates);

  return {
    ...portfolio,
    ...updates,
    lastPublishedAt: new Date().toISOString(),
  };
}

export async function updatePortfolioVisibility(portfolio, visibility) {
  if (!db || !portfolio?.id) {
    throw new Error('Portfolio visibility is not available.');
  }

  const normalizedVisibility = VISIBILITY_OPTIONS.includes(visibility) ? visibility : 'public';
  const updates = {
    visibility: normalizedVisibility,
    status: normalizedVisibility === 'private' ? 'Private' : portfolio.slug ? 'Published' : 'Draft',
  };

  await updateDoc(doc(db, 'generatedPortfolios', portfolio.id), updates);
  return { ...portfolio, ...updates };
}

export async function recordPortfolioView(portfolioId, visitorId, isNewVisitor) {
  if (!db || !portfolioId) return;

  const updates = {
    viewCount: increment(1),
  };

  if (visitorId && isNewVisitor) {
    updates.uniqueVisitorCount = increment(1);
    updates.visitorKeys = arrayUnion(visitorId);
  }

  await updateDoc(doc(db, 'generatedPortfolios', portfolioId), updates);
}

export async function recordPortfolioShare(portfolioId) {
  if (!db || !portfolioId) return;

  await updateDoc(doc(db, 'generatedPortfolios', portfolioId), {
    shareCount: increment(1),
  });
}
