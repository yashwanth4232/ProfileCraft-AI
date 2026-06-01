import { useMemo, useState } from 'react';
import Button from '../components/Button';
import PortfolioRenderer from '../components/PortfolioRenderer';
import { submitPortfolioReview } from '../services/collaboration';

const ratingFields = [
  ['professionalism', 'Professionalism'],
  ['projectQuality', 'Project Quality'],
  ['design', 'Design'],
  ['technicalDepth', 'Technical Depth'],
  ['recruiterReadiness', 'Recruiter Readiness'],
];

const commentSections = ['About Section', 'Skills Section', 'Projects Section', 'Experience Section', 'Certifications Section'];

function StarRating({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className={`text-2xl ${star <= value ? 'text-amber-400' : 'text-slate-300'}`}
          onClick={() => onChange(star)}
          aria-label={`${star} stars`}
        >
          *
        </button>
      ))}
    </div>
  );
}

export default function PortfolioReviewPage({ reviewRequest }) {
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [ratings, setRatings] = useState({
    professionalism: 4,
    projectQuality: 4,
    design: 4,
    technicalDepth: 4,
    recruiterReadiness: 4,
  });
  const [comments, setComments] = useState(
    commentSections.reduce((result, section) => ({ ...result, [section]: '' }), {}),
  );
  const [suggestions, setSuggestions] = useState({
    missingSkills: '',
    projectDescriptions: '',
    certifications: '',
    enhancements: '',
  });

  const averageRating = useMemo(() => {
    const values = Object.values(ratings);
    return values.reduce((total, value) => total + value, 0) / values.length;
  }, [ratings]);

  const handleSubmit = async () => {
    setError('');

    try {
      await submitPortfolioReview(reviewRequest, {
        rating: {
          ...ratings,
          average: Number(averageRating.toFixed(1)),
        },
        comments: Object.entries(comments)
          .filter(([, value]) => value.trim())
          .map(([section, comment]) => ({ section, comment })),
        suggestions: Object.entries(suggestions)
          .filter(([, value]) => value.trim())
          .map(([section, suggestion]) => ({ section, text: suggestion })),
      });
      setSubmitted(true);
    } catch {
      setError('Unable to submit review. Please try again.');
    }
  };

  if (submitted || reviewRequest.status === 'Completed') {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-slate-950">
        <section className="max-w-xl rounded-lg border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-3xl font-bold">Review Submitted</h1>
          <p className="mt-3 text-slate-600">Thank you. The portfolio owner will see your feedback.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <section className="mx-auto max-w-7xl px-5 py-8 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Review</p>
          <h1 className="mt-2 text-3xl font-bold">{reviewRequest.portfolioName}</h1>
          <p className="mt-2 text-slate-600">
            Reviewer: {reviewRequest.reviewerName} ({reviewRequest.reviewerRole})
          </p>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <section className="h-[78vh] overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-sm">
            <PortfolioRenderer portfolio={reviewRequest.portfolioSnapshot} />
          </section>

          <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">Review Form</h2>
            <div className="mt-5 grid gap-4">
              {ratingFields.map(([field, label]) => (
                <div key={field} className="flex items-center justify-between gap-4 rounded-lg bg-slate-50 p-3">
                  <span className="text-sm font-bold text-slate-700">{label}</span>
                  <StarRating value={ratings[field]} onChange={(value) => setRatings((current) => ({ ...current, [field]: value }))} />
                </div>
              ))}
              <p className="text-sm font-bold text-emerald-700">Overall Average: {averageRating.toFixed(1)} / 5</p>

              {commentSections.map((section) => (
                <label key={section} className="block">
                  <span className="text-sm font-bold text-slate-700">{section}</span>
                  <textarea
                    value={comments[section]}
                    onChange={(event) => setComments((current) => ({ ...current, [section]: event.target.value }))}
                    className="mt-2 min-h-20 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              ))}

              {[
                ['missingSkills', 'Missing Skills'],
                ['projectDescriptions', 'Better Project Descriptions'],
                ['certifications', 'Additional Certifications'],
                ['enhancements', 'Portfolio Enhancements'],
              ].map(([field, label]) => (
                <label key={field} className="block">
                  <span className="text-sm font-bold text-slate-700">{label}</span>
                  <textarea
                    value={suggestions[field]}
                    onChange={(event) => setSuggestions((current) => ({ ...current, [field]: event.target.value }))}
                    className="mt-2 min-h-16 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                  />
                </label>
              ))}

              {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
              <Button onClick={handleSubmit}>Submit Review</Button>
            </div>
          </section>
        </div>
      </section>
    </main>
  );
}
