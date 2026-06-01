import { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Download, ExternalLink, Save, Search, Sparkles } from 'lucide-react';
import Button from '../components/Button';
import PageLoading from '../components/PageLoading';
import useAuth from '../hooks/useAuth';
import useNotifications from '../hooks/useNotifications';
import { matchJobToPortfolio } from '../services/recruiterApi';
import {
  listJobMatches,
  listSavedCandidates,
  recordRecruiterPortfolioView,
  recordRecruiterSearch,
  saveCandidateToShortlist,
  saveJobMatch,
  searchPublicPortfolios,
  upsertRecruiterProfile,
} from '../services/recruiters';
import { portfolioName } from '../utils/formatters';

function contactInfo(portfolio) {
  const contact = portfolio.portfolioData?.contact || {};
  return {
    email: contact.email || '',
    linkedIn: contact.linkedIn || portfolio.socialLinks?.linkedIn || '',
    portfolioUrl: portfolio.publishedUrl || `/p/${portfolio.slug || portfolio.id}`,
  };
}

function exportShortlistCsv(savedCandidates) {
  const headers = ['Candidate Name', 'Email', 'LinkedIn', 'Portfolio URL', 'Shortlist'];
  const rows = savedCandidates.map((candidate) => [
    candidate.candidateName,
    candidate.candidateEmail,
    candidate.linkedIn,
    candidate.portfolioUrl,
    candidate.shortlistName,
  ]);
  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${String(cell || '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new window.Blob([csv], { type: 'text/csv' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'profilecraft-shortlist.csv';
  document.body.appendChild(link);
  link.click();
  URL.revokeObjectURL(link.href);
  link.remove();
}

function CandidateCard({ portfolio, selected, match, onView, onSelect, onSave }) {
  const contact = contactInfo(portfolio);

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase text-emerald-700">{portfolio.portfolioData?.hero?.headline || 'Public Portfolio'}</p>
          <h3 className="mt-2 text-xl font-bold text-slate-950">{portfolioName(portfolio)}</h3>
          <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
            {portfolio.portfolioData?.hero?.subheadline || portfolio.portfolioData?.professionalSummary}
          </p>
        </div>
        <span className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700">
          {match?.matchScore ? `${match.matchScore}% Match` : 'Public'}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {(portfolio.portfolioData?.skills || []).slice(0, 6).map((skill) => (
          <span key={`${portfolio.id}-${skill.name}`} className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800">
            {skill.name}
          </span>
        ))}
      </div>

      <div className="mt-4 grid gap-2 text-sm text-slate-600">
        <p>Email: {contact.email || 'Not provided'}</p>
        <p className="truncate">LinkedIn: {contact.linkedIn || 'Not provided'}</p>
        <p className="truncate">Portfolio: {contact.portfolioUrl}</p>
      </div>

      {selected && match ? (
        <div className="mt-4 grid gap-3 rounded-lg bg-slate-50 p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Matched Skills</p>
              <p className="mt-1 text-sm text-slate-700">{match.matchedSkills?.join(', ') || 'Not available'}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Missing Skills</p>
              <p className="mt-1 text-sm text-slate-700">{match.missingSkills?.join(', ') || 'Not available'}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-slate-500">Recommended Skills</p>
              <p className="mt-1 text-sm text-slate-700">{match.recommendedSkills?.join(', ') || 'Not available'}</p>
            </div>
          </div>
          <p className="text-sm leading-6 text-slate-700">{match.matchSummary}</p>
        </div>
      ) : null}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="ghost" onClick={onView}>
          <ExternalLink className="h-4 w-4" aria-hidden="true" />
          View Profile
        </Button>
        <Button variant="ghost" onClick={onSelect}>
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Match JD
        </Button>
        <Button onClick={onSave}>
          <Save className="h-4 w-4" aria-hidden="true" />
          Save Portfolio
        </Button>
      </div>
    </article>
  );
}

export default function RecruiterPortal() {
  const { user, signInWithGoogle, logout } = useAuth();
  const { notify } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [portfolios, setPortfolios] = useState([]);
  const [savedCandidates, setSavedCandidates] = useState([]);
  const [jobMatches, setJobMatches] = useState([]);
  const [activeMatchPortfolioId, setActiveMatchPortfolioId] = useState('');
  const [isMatching, setIsMatching] = useState(false);

  useEffect(() => {
    async function loadRecruiterData() {
      if (!user) return;
      setLoading(true);

      try {
        await upsertRecruiterProfile(user);
        const [saved, matches] = await Promise.all([
          listSavedCandidates(user.uid),
          listJobMatches(user.uid),
        ]);
        setSavedCandidates(saved);
        setJobMatches(matches);
      } catch {
        notify('Unable to load recruiter dashboard.', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadRecruiterData();
  }, [notify, user]);

  const latestMatches = useMemo(
    () => [...jobMatches].sort((first, second) => (second.matchScore || 0) - (first.matchScore || 0)).slice(0, 3),
    [jobMatches],
  );

  const recentSearches = useMemo(() => {
    const terms = [searchTerm, ...jobMatches.map((match) => match.jobDescription?.slice(0, 48))].filter(Boolean);
    return [...new Set(terms)].slice(0, 4);
  }, [jobMatches, searchTerm]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (signInError) {
      notify(signInError.message, 'error');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSearch = async () => {
    setLoading(true);

    try {
      const results = await searchPublicPortfolios(searchTerm);
      setPortfolios(results);
      await recordRecruiterSearch(user, searchTerm, results);
      notify(`${results.length} portfolio${results.length === 1 ? '' : 's'} found.`);
    } catch {
      notify('Unable to search portfolios.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleView = async (portfolio) => {
    await recordRecruiterPortfolioView(portfolio.id);
    window.open(`/p/${portfolio.slug || portfolio.id}`, '_blank', 'noopener,noreferrer');
  };

  const handleSave = async (portfolio) => {
    try {
      const saved = await saveCandidateToShortlist(user, portfolio);
      setSavedCandidates((current) => [saved, ...current]);
      notify('Candidate saved to shortlist.');
    } catch {
      notify('Unable to save candidate.', 'error');
    }
  };

  const handleMatch = async (portfolio) => {
    if (!jobDescription.trim()) {
      notify('Add a job description first.', 'error');
      return;
    }

    setActiveMatchPortfolioId(portfolio.id);
    setIsMatching(true);

    try {
      const match = await matchJobToPortfolio(portfolio, jobDescription);
      const stored = await saveJobMatch(user, portfolio, jobDescription, match);
      setJobMatches((current) => [stored, ...current]);
      notify('AI match score generated.');
    } catch {
      notify('Unable to generate match score.', 'error');
    } finally {
      setIsMatching(false);
    }
  };

  const matchForPortfolio = (portfolioId) => jobMatches.find((match) => match.portfolioId === portfolioId)?.match;

  if (!user) {
    return (
      <main className="min-h-screen bg-slate-950 px-5 py-16 text-white">
        <section className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-300">Recruiter Portal</p>
            <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
              Discover candidates through AI-powered portfolios.
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-300">
              Search public ProfileCraft portfolios, compare candidates against job descriptions, and build shortlists.
            </p>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/10 p-6 shadow-2xl">
            <BriefcaseBusiness className="h-10 w-10 text-emerald-300" aria-hidden="true" />
            <h2 className="mt-4 text-2xl font-bold">Recruiter Sign In</h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              Sign in to save candidates, generate AI match scores, and export shortlists.
            </p>
            <Button className="mt-6" onClick={handleSignIn} disabled={isSigningIn}>
              {isSigningIn ? 'Signing in...' : 'Sign In'}
            </Button>
          </div>
        </section>
      </main>
    );
  }

  if (loading && !portfolios.length && !savedCandidates.length) {
    return <PageLoading label="Loading Recruiter Dashboard..." />;
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-700">Recruiter Dashboard</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal">Candidate Discovery</h1>
            <p className="mt-2 text-slate-600">{user.email}</p>
          </div>
          <Button variant="ghost" onClick={logout}>Logout</Button>
        </div>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
            <label className="block">
              <span className="text-sm font-bold text-slate-700">Search Portfolios</span>
              <div className="relative mt-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Skills, technologies, certifications, education, experience, role"
                  className="h-12 w-full rounded-lg border border-slate-300 pl-10 pr-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                />
              </div>
            </label>
            <label className="block">
              <span className="text-sm font-bold text-slate-700">Job Description</span>
              <textarea
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                placeholder="Paste a job description to generate AI match scores."
                className="mt-2 min-h-12 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            </label>
            <Button onClick={handleSearch} disabled={loading}>
              Search
            </Button>
          </div>
        </section>

        <div className="mt-6 grid gap-5 lg:grid-cols-3">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Recent Searches</h2>
            <div className="mt-4 grid gap-2">
              {recentSearches.length ? recentSearches.map((term) => (
                <p key={term} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{term}</p>
              )) : <p className="text-sm text-slate-600">No searches yet.</p>}
            </div>
          </section>
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold">Saved Candidates</h2>
              <Button variant="ghost" onClick={() => exportShortlistCsv(savedCandidates)} disabled={!savedCandidates.length}>
                <Download className="h-4 w-4" aria-hidden="true" />
                Export
              </Button>
            </div>
            <p className="mt-4 text-3xl font-bold">{savedCandidates.length}</p>
          </section>
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Top Matches</h2>
            <div className="mt-4 grid gap-2">
              {latestMatches.length ? latestMatches.map((match) => (
                <p key={match.id} className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                  {match.candidateName}: {match.matchScore}%
                </p>
              )) : <p className="text-sm text-slate-600">No match scores yet.</p>}
            </div>
          </section>
        </div>

        <section className="mt-6 grid gap-5">
          {portfolios.length ? portfolios.map((portfolio) => (
            <CandidateCard
              key={portfolio.id}
              portfolio={portfolio}
              selected={activeMatchPortfolioId === portfolio.id}
              match={matchForPortfolio(portfolio.id)}
              onView={() => handleView(portfolio)}
              onSelect={() => handleMatch(portfolio)}
              onSave={() => handleSave(portfolio)}
            />
          )) : (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-sm">
              <h2 className="text-2xl font-bold">Search public portfolios.</h2>
              <p className="mt-2 text-slate-600">Try a role, skill, technology, certification, school, or experience keyword.</p>
            </div>
          )}
        </section>

        {isMatching ? (
          <div className="fixed bottom-4 right-4 rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white">
            Generating match score...
          </div>
        ) : null}
      </section>
    </main>
  );
}
