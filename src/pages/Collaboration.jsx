import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/Button';
import ConfirmationModal from '../components/ConfirmationModal';
import PageLoading from '../components/PageLoading';
import useAuth from '../hooks/useAuth';
import useNotifications from '../hooks/useNotifications';
import {
  applyFeedbackSuggestion,
  archiveReviewRequest,
  comparePortfolioVersions,
  deleteReview,
  listPortfolioFeedback,
  listPortfolioVersions,
  listReviewRequests,
  listReviews,
  restorePortfolioVersion,
  updateFeedbackStatus,
} from '../services/collaboration';
import { getGeneratedPortfolio, listGeneratedPortfolios } from '../services/generatedPortfolios';
import { formatDate, portfolioName } from '../utils/formatters';

function avgRating(reviews) {
  if (!reviews.length) return '0.0';
  const average = reviews.reduce((total, review) => total + (review.rating?.average || 0), 0) / reviews.length;
  return average.toFixed(1);
}

export default function Collaboration() {
  const { user } = useAuth();
  const { notify } = useNotifications();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [portfolios, setPortfolios] = useState([]);
  const [requests, setRequests] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [versions, setVersions] = useState([]);
  const [selectedPortfolioId, setSelectedPortfolioId] = useState('');
  const [selectedReview, setSelectedReview] = useState(null);
  const [restoreVersion, setRestoreVersion] = useState(null);

  useEffect(() => {
    async function loadCollaboration() {
      try {
        const [portfolioData, requestData, reviewData, feedbackData] = await Promise.all([
          listGeneratedPortfolios(user.uid),
          listReviewRequests(user.uid),
          listReviews(user.uid),
          listPortfolioFeedback(user.uid),
        ]);
        setPortfolios(portfolioData);
        setRequests(requestData);
        setReviews(reviewData);
        setFeedback(feedbackData);
        const firstPortfolioId = portfolioData[0]?.id || '';
        setSelectedPortfolioId(firstPortfolioId);
        if (firstPortfolioId) {
          setVersions(await listPortfolioVersions(firstPortfolioId));
        }
      } catch {
        notify('Unable to load collaboration dashboard.', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadCollaboration();
  }, [notify, user.uid]);

  const pendingRequests = useMemo(() => requests.filter((request) => request.status !== 'Completed'), [requests]);
  const completedRequests = useMemo(() => requests.filter((request) => request.status === 'Completed'), [requests]);
  const openFeedback = useMemo(() => feedback.filter((item) => item.status !== 'Applied' && item.status !== 'Dismissed'), [feedback]);
  const appliedSuggestions = useMemo(() => feedback.filter((item) => item.status === 'Applied'), [feedback]);
  const mostCommentedSection = useMemo(() => {
    const counts = reviews
      .flatMap((review) => review.comments || [])
      .reduce((result, comment) => {
        result[comment.section] = (result[comment.section] || 0) + 1;
        return result;
      }, {});
    return Object.entries(counts).sort((first, second) => second[1] - first[1])[0]?.[0] || 'Not available';
  }, [reviews]);
  const versionComparison = useMemo(
    () => (versions.length >= 2 ? comparePortfolioVersions(versions[versions.length - 2], versions[versions.length - 1]) : null),
    [versions],
  );

  const groupedSuggestions = useMemo(
    () => ({
      ai: portfolios.flatMap((portfolio) =>
        (portfolio.advisorAnalysis?.recommendations || []).map((suggestion) => ({
          id: `${portfolio.id}-${suggestion}`,
          source: 'AI Suggestions',
          portfolioId: portfolio.id,
          suggestion,
          status: 'Open',
        })),
      ),
      mentor: openFeedback.filter((item) => item.reviewerRole === 'Mentor' || item.reviewerRole === 'Faculty'),
      recruiter: openFeedback.filter((item) => item.reviewerRole === 'Recruiter'),
      peer: openFeedback.filter((item) => !['Mentor', 'Faculty', 'Recruiter'].includes(item.reviewerRole)),
    }),
    [openFeedback, portfolios],
  );

  const timeline = useMemo(() => {
    const generated = portfolios.map((portfolio) => ({
      id: `${portfolio.id}-generated`,
      label: 'Portfolio Generated',
      date: portfolio.createdAt,
      name: portfolioName(portfolio),
    }));
    const published = portfolios
      .filter((portfolio) => portfolio.lastPublishedAt)
      .map((portfolio) => ({
        id: `${portfolio.id}-published`,
        label: 'Portfolio Published',
        date: portfolio.lastPublishedAt,
        name: portfolioName(portfolio),
      }));
    const requested = requests.map((request) => ({
      id: `${request.id}-requested`,
      label: 'Review Requested',
      date: request.createdAt,
      name: request.reviewerName,
    }));
    const submitted = reviews.map((review) => ({
      id: `${review.id}-submitted`,
      label: 'Review Submitted',
      date: review.createdAt,
      name: review.reviewerName,
    }));
    const updated = versions.map((version) => ({
      id: `${version.id}-version`,
      label: 'Portfolio Updated',
      date: version.createdAt,
      name: `Version ${version.versionNumber}`,
    }));

    return [...generated, ...published, ...requested, ...submitted, ...updated]
      .sort((first, second) => {
        const firstTime = first.date?.toMillis?.() || new Date(first.date || 0).getTime();
        const secondTime = second.date?.toMillis?.() || new Date(second.date || 0).getTime();
        return secondTime - firstTime;
      })
      .slice(0, 10);
  }, [portfolios, requests, reviews, versions]);

  const handleSelectPortfolio = async (portfolioId) => {
    setSelectedPortfolioId(portfolioId);
    setVersions(await listPortfolioVersions(portfolioId));
  };

  const handleApply = async (item) => {
    try {
      const portfolio = await getGeneratedPortfolio(item.portfolioId);
      await applyFeedbackSuggestion(portfolio, item);
      setFeedback((current) =>
        current.map((feedbackItem) => (feedbackItem.id === item.id ? { ...feedbackItem, status: 'Applied' } : feedbackItem)),
      );
      setVersions(await listPortfolioVersions(item.portfolioId));
      notify('Portfolio Updated');
    } catch {
      notify('Unable to apply suggestion.', 'error');
    }
  };

  const handleDismiss = async (item) => {
    await updateFeedbackStatus(item.id, 'Dismissed');
    setFeedback((current) =>
      current.map((feedbackItem) => (feedbackItem.id === item.id ? { ...feedbackItem, status: 'Dismissed' } : feedbackItem)),
    );
    notify('Suggestion dismissed.');
  };

  const handleArchiveRequest = async (requestId) => {
    await archiveReviewRequest(requestId);
    setRequests((current) =>
      current.map((request) => (request.id === requestId ? { ...request, status: 'Archived' } : request)),
    );
    notify('Review archived.');
  };

  const handleDeleteReview = async (review) => {
    await deleteReview(review);
    setReviews((current) => current.filter((item) => item.id !== review.id));
    notify('Review deleted.');
  };

  const handleRestoreVersion = async () => {
    try {
      const portfolio = await getGeneratedPortfolio(restoreVersion.portfolioId);
      await restorePortfolioVersion(portfolio, restoreVersion);
      setVersions(await listPortfolioVersions(restoreVersion.portfolioId));
      setRestoreVersion(null);
      notify('Version Restored');
    } catch {
      notify('Unable to restore version.', 'error');
    }
  };

  if (loading) {
    return <PageLoading label="Loading Collaboration..." />;
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-700">Collaboration</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal">Portfolio Reviews</h1>
          </div>
          <Button onClick={() => navigate('/my-portfolios')}>Request Review</Button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-4">
          {[
            ['Pending Reviews', pendingRequests.length],
            ['Completed Reviews', completedRequests.length],
            ['Total Suggestions', feedback.length],
            ['Applied Suggestions', appliedSuggestions.length],
            ['Average Rating', avgRating(reviews)],
          ].map(([label, value]) => (
            <article key={label} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <p className="text-sm font-bold text-slate-500">{label}</p>
              <p className="mt-2 text-3xl font-bold">{value}</p>
            </article>
          ))}
        </div>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Dashboard Insights</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <article className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Total Reviews</p>
              <p className="mt-2 text-3xl font-bold">{reviews.length}</p>
            </article>
            <article className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Average Rating</p>
              <p className="mt-2 text-3xl font-bold">{avgRating(reviews)} / 5</p>
            </article>
            <article className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Most Commented Section</p>
              <p className="mt-2 text-xl font-bold">{mostCommentedSection}</p>
            </article>
          </div>
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Review Requests Sent</h2>
            <div className="mt-4 grid gap-3">
              {requests.length ? requests.map((request) => (
                <article key={request.id} className="rounded-lg bg-slate-50 p-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold">{request.reviewerName}</p>
                      <p className="text-sm text-slate-600">{request.reviewerRole} - {request.status}</p>
                    </div>
                    <button
                      className="text-sm font-bold text-emerald-700"
                      onClick={() => window.navigator.clipboard.writeText(request.reviewLink)}
                    >
                      Copy Link
                    </button>
                    <button className="text-sm font-bold text-slate-600" onClick={() => handleArchiveRequest(request.id)}>
                      Archive Review
                    </button>
                  </div>
                </article>
              )) : <p className="text-sm text-slate-600">No review requests sent yet.</p>}
            </div>
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Completed Reviews</h2>
            <div className="mt-4 grid gap-3">
              {reviews.length ? reviews.map((review) => (
                <article key={review.id} className="rounded-lg bg-slate-50 p-4">
                  <p className="font-bold">{review.reviewerName} ({review.reviewerRole})</p>
                  <p className="mt-1 text-sm text-slate-600">Average Rating: {review.rating?.average || 0} / 5</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button variant="ghost" onClick={() => setSelectedReview(review)}>View Review</Button>
                    <Button variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => handleDeleteReview(review)}>
                      Delete Review
                    </Button>
                  </div>
                </article>
              )) : <p className="text-sm text-slate-600">No completed reviews yet.</p>}
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Unified Feedback</h2>
          <div className="mt-4 grid gap-4 lg:grid-cols-3">
            {[
              ['AI Suggestions', groupedSuggestions.ai],
              ['Mentor Suggestions', groupedSuggestions.mentor],
              ['Recruiter Suggestions', groupedSuggestions.recruiter],
            ].map(([title, items]) => (
              <div key={title} className="rounded-lg bg-slate-50 p-4">
                <h3 className="font-bold">{title}</h3>
                <div className="mt-3 grid gap-3">
                  {items.length ? items.map((item) => (
                    <article key={item.id} className="rounded-lg bg-white p-3 text-sm text-slate-700">
                      <p>{item.suggestion}</p>
                      {'reviewerRole' in item ? (
                        <div className="mt-3 flex gap-2">
                          <Button variant="ghost" onClick={() => handleApply(item)}>Apply Suggestion</Button>
                          <Button variant="ghost" onClick={() => handleDismiss(item)}>Dismiss Suggestion</Button>
                        </div>
                      ) : null}
                    </article>
                  )) : <p className="text-sm text-slate-600">No suggestions yet.</p>}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold">Portfolio Version History</h2>
            <select
              value={selectedPortfolioId}
              onChange={(event) => handleSelectPortfolio(event.target.value)}
              className="h-11 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              {portfolios.map((portfolio) => (
                <option key={portfolio.id} value={portfolio.id}>{portfolioName(portfolio)}</option>
              ))}
            </select>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {versions.length ? versions.map((version) => (
              <article key={version.id} className="rounded-lg bg-slate-50 p-4">
                <p className="font-bold">Version {version.versionNumber}</p>
                <p className="mt-1 text-sm text-slate-600">{formatDate(version.createdAt)}</p>
                <p className="mt-2 text-sm text-slate-700">Portfolio Score: {version.portfolioScore || 0}</p>
                <p className="text-sm text-slate-700">ATS Score: {version.atsScore || 0}</p>
                <p className="text-sm text-slate-700">Role Match: {version.roleMatchScore || 0}%</p>
                <Button className="mt-3" variant="ghost" onClick={() => setRestoreVersion(version)}>
                  Restore Previous Version
                </Button>
              </article>
            )) : <p className="text-sm text-slate-600">No versions tracked yet.</p>}
          </div>
          {versionComparison ? (
            <div className="mt-4 grid gap-4 rounded-lg bg-emerald-50 p-4 text-sm text-emerald-950 md:grid-cols-2">
              <div>
                <p className="font-bold">Added</p>
                <p>Skills: {versionComparison.skillsAdded.join(', ') || 'None'}</p>
                <p>Projects: {versionComparison.projectsAdded.join(', ') || 'None'}</p>
                <p>Recommendations: {versionComparison.recommendationsAdded.join(', ') || 'None'}</p>
              </div>
              <div>
                <p className="font-bold">Removed / Score Changes</p>
                <p>Skills removed: {versionComparison.skillsRemoved.join(', ') || 'None'}</p>
                <p>Projects removed: {versionComparison.projectsRemoved.join(', ') || 'None'}</p>
                <p>Portfolio score change: {versionComparison.scoreChange}</p>
                <p>ATS score change: {versionComparison.atsChange}</p>
              </div>
            </div>
          ) : null}
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Activity Timeline</h2>
          <div className="mt-4 grid gap-3">
            {timeline.map((item) => (
              <article key={item.id} className="rounded-lg bg-slate-50 p-4">
                <p className="font-bold">{item.label}</p>
                <p className="mt-1 text-sm text-slate-600">{item.name} - {formatDate(item.date)}</p>
              </article>
            ))}
          </div>
        </section>
      </section>
      {selectedReview ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 px-5">
          <section className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold">Review Details</h2>
                <p className="mt-1 text-sm text-slate-600">{selectedReview.reviewerName} - {selectedReview.reviewerRole}</p>
              </div>
              <button className="text-sm font-bold text-slate-500" onClick={() => setSelectedReview(null)}>Close</button>
            </div>
            <div className="mt-5 grid gap-3">
              {(selectedReview.comments || []).map((comment) => (
                <article key={`${comment.section}-${comment.comment}`} className="rounded-lg bg-slate-50 p-4">
                  <p className="font-bold">{comment.section}</p>
                  <p className="mt-1 text-sm text-slate-700">{comment.comment}</p>
                </article>
              ))}
            </div>
          </section>
        </div>
      ) : null}
      <ConfirmationModal
        open={Boolean(restoreVersion)}
        title="Restore Version"
        message={`Restore Version ${restoreVersion?.versionNumber || ''}? A new version will be created before restoring.`}
        confirmLabel="Restore Version"
        onCancel={() => setRestoreVersion(null)}
        onConfirm={handleRestoreVersion}
      />
    </main>
  );
}
