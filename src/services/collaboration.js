import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { updateGeneratedPortfolio } from './generatedPortfolios';
import { portfolioName } from '../utils/formatters';

export const REVIEWER_ROLES = ['Mentor', 'Recruiter', 'Faculty', 'Friend', 'Other'];

function secureToken() {
  const bytes = new Uint8Array(24);
  window.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function reviewLink(reviewId, token) {
  return `${window.location.origin}/review/${reviewId}?token=${token}`;
}

export function isReviewRequestAccessible(reviewRequest, token) {
  if (!reviewRequest || !token || reviewRequest.accessToken !== token) return false;
  const expiryDate = reviewRequest.expiresAt?.toDate?.() || new Date(reviewRequest.expiresAt || 0);
  if (reviewRequest.expiresAt && expiryDate.getTime() < Date.now()) return false;
  return reviewRequest.status !== 'Archived' && reviewRequest.status !== 'Deleted';
}

export async function createReviewRequest(portfolio, reviewer) {
  if (!db || !portfolio?.id) {
    throw new Error('Review requests are not available.');
  }

  const accessToken = secureToken();
  const expiresAt = Timestamp.fromDate(new Date(Date.now() + 1000 * 60 * 60 * 24 * 30));
  const request = {
    ownerId: portfolio.userId,
    portfolioId: portfolio.id,
    portfolioName: portfolioName(portfolio),
    portfolioSnapshot: portfolio,
    accessToken,
    expiresAt,
    reviewerName: reviewer.reviewerName,
    reviewerEmail: reviewer.reviewerEmail,
    reviewerRole: reviewer.reviewerRole,
    status: 'Pending',
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, 'reviewRequests'), request);
  const link = reviewLink(docRef.id, accessToken);

  await updateDoc(doc(db, 'reviewRequests', docRef.id), {
    reviewLink: link,
  });

  return {
    id: docRef.id,
    ...request,
    reviewLink: link,
    createdAt: new Date().toISOString(),
  };
}

export async function getReviewRequest(reviewId) {
  if (!db || !reviewId) {
    throw new Error('Review request is not available.');
  }

  const snapshot = await getDoc(doc(db, 'reviewRequests', reviewId));
  if (!snapshot.exists()) {
    throw new Error('Review request was not found.');
  }

  return {
    id: snapshot.id,
    ...snapshot.data(),
  };
}

export async function listReviewRequests(ownerId) {
  if (!db || !ownerId) return [];

  const snapshot = await getDocs(
    query(collection(db, 'reviewRequests'), where('ownerId', '==', ownerId), orderBy('createdAt', 'desc')),
  );
  return snapshot.docs.map((requestDoc) => ({
    id: requestDoc.id,
    ...requestDoc.data(),
  }));
}

export async function submitPortfolioReview(reviewRequest, review) {
  if (!db || !reviewRequest?.id) {
    throw new Error('Portfolio review is not available.');
  }

  const reviewRecord = {
    reviewRequestId: reviewRequest.id,
    ownerId: reviewRequest.ownerId,
    portfolioId: reviewRequest.portfolioId,
    reviewerName: reviewRequest.reviewerName,
    reviewerRole: reviewRequest.reviewerRole,
    reviewerEmail: reviewRequest.reviewerEmail,
    reviewAccessToken: reviewRequest.accessToken,
    rating: review.rating,
    comments: review.comments,
    suggestions: review.suggestions,
    createdAt: serverTimestamp(),
  };

  const reviewRef = await addDoc(collection(db, 'reviews'), reviewRecord);
  await updateDoc(doc(db, 'reviewRequests', reviewRequest.id), {
    status: 'Completed',
    completedAt: serverTimestamp(),
    reviewId: reviewRef.id,
  });

  const feedbackRecords = review.suggestions.map((suggestion) => ({
    ownerId: reviewRequest.ownerId,
    portfolioId: reviewRequest.portfolioId,
    reviewId: reviewRef.id,
    reviewerRole: reviewRequest.reviewerRole,
    source: reviewRequest.reviewerRole,
    suggestion: suggestion.text || suggestion,
    section: suggestion.section || 'General',
    reviewAccessToken: reviewRequest.accessToken,
    status: 'Open',
    createdAt: serverTimestamp(),
  }));

  await Promise.all(feedbackRecords.map((feedback) => addDoc(collection(db, 'portfolioFeedback'), feedback)));

  return {
    id: reviewRef.id,
    ...reviewRecord,
    createdAt: new Date().toISOString(),
  };
}

export async function deleteReview(review) {
  if (!db || !review?.id) return;

  await deleteDoc(doc(db, 'reviews', review.id));
  if (review.reviewRequestId) {
    await updateDoc(doc(db, 'reviewRequests', review.reviewRequestId), {
      status: 'Deleted',
      updatedAt: serverTimestamp(),
    });
  }
}

export async function archiveReviewRequest(requestId) {
  if (!db || !requestId) return;

  await updateDoc(doc(db, 'reviewRequests', requestId), {
    status: 'Archived',
    updatedAt: serverTimestamp(),
  });
}

export async function listReviews(ownerId) {
  if (!db || !ownerId) return [];

  const snapshot = await getDocs(
    query(collection(db, 'reviews'), where('ownerId', '==', ownerId), orderBy('createdAt', 'desc')),
  );
  return snapshot.docs.map((reviewDoc) => ({
    id: reviewDoc.id,
    ...reviewDoc.data(),
  }));
}

export async function listPortfolioFeedback(ownerId) {
  if (!db || !ownerId) return [];

  const snapshot = await getDocs(
    query(collection(db, 'portfolioFeedback'), where('ownerId', '==', ownerId), orderBy('createdAt', 'desc')),
  );
  return snapshot.docs.map((feedbackDoc) => ({
    id: feedbackDoc.id,
    ...feedbackDoc.data(),
  }));
}

export async function updateFeedbackStatus(feedbackId, status) {
  if (!db || !feedbackId) return;

  await updateDoc(doc(db, 'portfolioFeedback', feedbackId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function createPortfolioVersion(portfolio, reason = 'Portfolio Updated') {
  if (!db || !portfolio?.id) return null;

  const versions = await listPortfolioVersions(portfolio.id);
  const versionNumber = versions.length + 1;
  const record = {
    ownerId: portfolio.userId,
    portfolioId: portfolio.id,
    versionNumber,
    reason,
    portfolioData: portfolio.portfolioData,
    portfolioScore: portfolio.portfolioScore || 0,
    atsScore: portfolio.atsScore || 0,
    roleMatchScore: portfolio.roleMatchScore || 0,
    recommendations: portfolio.recommendations || [],
    createdAt: serverTimestamp(),
  };
  const versionRef = await addDoc(collection(db, 'portfolioVersions'), record);

  return {
    id: versionRef.id,
    ...record,
    createdAt: new Date().toISOString(),
  };
}

export async function listPortfolioVersions(portfolioId) {
  if (!db || !portfolioId) return [];

  const snapshot = await getDocs(
    query(collection(db, 'portfolioVersions'), where('portfolioId', '==', portfolioId), orderBy('versionNumber', 'asc')),
  );
  return snapshot.docs.map((versionDoc) => ({
    id: versionDoc.id,
    ...versionDoc.data(),
  }));
}

export async function applyFeedbackSuggestion(portfolio, feedback) {
  if (!portfolio?.id || !feedback?.suggestion) return null;

  await createPortfolioVersion(portfolio, 'Before Feedback Applied');
  const section = (feedback.section || feedback.suggestion || '').toLowerCase();
  const suggestion = feedback.suggestion || '';
  const portfolioData = portfolio.portfolioData || {};
  const nextPortfolioData = {
    ...portfolioData,
  };

  if (section.includes('skill')) {
    const existingSkills = Array.isArray(portfolioData.skills) ? portfolioData.skills : [];
    nextPortfolioData.skills = [
      ...existingSkills,
      {
        name: suggestion.replace(/^missingSkills:\s*/i, '').slice(0, 80) || 'Reviewer suggested skill',
        category: 'Reviewer Suggested',
        level: 'Recommended',
      },
    ];
  } else if (section.includes('project')) {
    const projects = Array.isArray(portfolioData.projects) ? [...portfolioData.projects] : [];
    if (projects.length) {
      projects[0] = {
        ...projects[0],
        description: `${projects[0].description || ''}\n\nReviewer suggestion: ${suggestion}`.trim(),
      };
      nextPortfolioData.projects = projects;
    }
  } else if (section.includes('certification')) {
    nextPortfolioData.certifications = [
      ...(Array.isArray(portfolioData.certifications) ? portfolioData.certifications : []),
      {
        name: suggestion.replace(/^certifications:\s*/i, '').slice(0, 100) || 'Reviewer suggested certification',
        issuer: 'Reviewer Suggested',
        summary: suggestion,
      },
    ];
  } else if (section.includes('experience')) {
    const experience = Array.isArray(portfolioData.experience) ? [...portfolioData.experience] : [];
    if (experience.length) {
      experience[0] = {
        ...experience[0],
        summary: `${experience[0].summary || ''}\n\nReviewer suggestion: ${suggestion}`.trim(),
      };
      nextPortfolioData.experience = experience;
    }
  } else {
    const currentAbout = portfolioData.about?.content || '';
    nextPortfolioData.about = {
      ...(portfolioData.about || { title: 'About Me' }),
      content: `${currentAbout}\n\nReviewer suggestion: ${suggestion}`.trim(),
    };
  }

  await updateGeneratedPortfolio(portfolio.id, {
    portfolioData: nextPortfolioData,
    generatedContent: nextPortfolioData,
  });
  await updateFeedbackStatus(feedback.id, 'Applied');
  await createPortfolioVersion({ ...portfolio, portfolioData: nextPortfolioData }, 'Feedback Applied');

  return {
    ...portfolio,
    portfolioData: nextPortfolioData,
    generatedContent: nextPortfolioData,
  };
}

export async function restorePortfolioVersion(portfolio, version) {
  if (!portfolio?.id || !version?.portfolioData) return null;

  await createPortfolioVersion(portfolio, 'Before Version Restore');
  await updateGeneratedPortfolio(portfolio.id, {
    portfolioData: version.portfolioData,
    generatedContent: version.portfolioData,
    portfolioScore: version.portfolioScore || 0,
    atsScore: version.atsScore || 0,
    roleMatchScore: version.roleMatchScore || 0,
    recommendations: version.recommendations || [],
  });
  await createPortfolioVersion(
    {
      ...portfolio,
      portfolioData: version.portfolioData,
      portfolioScore: version.portfolioScore || 0,
      atsScore: version.atsScore || 0,
      roleMatchScore: version.roleMatchScore || 0,
      recommendations: version.recommendations || [],
    },
    `Restored Version ${version.versionNumber}`,
  );

  return {
    ...portfolio,
    portfolioData: version.portfolioData,
    generatedContent: version.portfolioData,
  };
}

function namesFromList(items, key) {
  return new Set((Array.isArray(items) ? items : []).map((item) => item?.[key]).filter(Boolean));
}

function diffSet(current, previous) {
  return {
    added: [...current].filter((item) => !previous.has(item)),
    removed: [...previous].filter((item) => !current.has(item)),
  };
}

export function comparePortfolioVersions(previousVersion, currentVersion) {
  if (!previousVersion || !currentVersion) return null;

  const previousData = previousVersion.portfolioData || {};
  const currentData = currentVersion.portfolioData || {};
  const skills = diffSet(namesFromList(currentData.skills, 'name'), namesFromList(previousData.skills, 'name'));
  const projects = diffSet(namesFromList(currentData.projects, 'title'), namesFromList(previousData.projects, 'title'));
  const recommendations = diffSet(
    new Set(currentVersion.recommendations || []),
    new Set(previousVersion.recommendations || []),
  );

  return {
    skillsAdded: skills.added,
    skillsRemoved: skills.removed,
    projectsAdded: projects.added,
    projectsRemoved: projects.removed,
    scoreChange: (currentVersion.portfolioScore || 0) - (previousVersion.portfolioScore || 0),
    atsChange: (currentVersion.atsScore || 0) - (previousVersion.atsScore || 0),
    recommendationsAdded: recommendations.added,
  };
}
