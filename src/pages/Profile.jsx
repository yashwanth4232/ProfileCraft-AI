import { useEffect, useMemo, useState } from 'react';
import PageLoading from '../components/PageLoading';
import useAuth from '../hooks/useAuth';
import useNotifications from '../hooks/useNotifications';
import { PORTFOLIO_THEMES } from '../data/portfolioThemes';
import { listGeneratedPortfolios } from '../services/generatedPortfolios';
import { listPortfolioExports } from '../services/portfolioExports';
import { upsertUserProfile } from '../services/users';
import { themeName } from '../utils/formatters';

function mostUsedTheme(portfolios) {
  if (!portfolios.length) return 'Not available';

  const counts = portfolios.reduce((result, portfolio) => {
    result[portfolio.theme] = (result[portfolio.theme] || 0) + 1;
    return result;
  }, {});
  const [theme] = Object.entries(counts).sort((first, second) => second[1] - first[1])[0];
  return themeName(theme, PORTFOLIO_THEMES);
}

export default function Profile() {
  const { user } = useAuth();
  const { notify } = useNotifications();
  const [portfolios, setPortfolios] = useState([]);
  const [exports, setExports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadProfile() {
      try {
        await upsertUserProfile(user);
        const [portfolioData, exportData] = await Promise.all([
          listGeneratedPortfolios(user.uid),
          listPortfolioExports(user.uid),
        ]);
        setPortfolios(portfolioData);
        setExports(exportData);
      } catch {
        notify('Unable to load profile statistics.', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [notify, user]);

  const totalDownloads = useMemo(
    () => exports.reduce((total, exportRecord) => total + (exportRecord.downloadCount || 0), 0),
    [exports],
  );
  const recruiterSearches = useMemo(
    () => portfolios.reduce((total, portfolio) => total + (portfolio.recruiterSearchCount || 0), 0),
    [portfolios],
  );
  const recruiterViews = useMemo(
    () => portfolios.reduce((total, portfolio) => total + (portfolio.recruiterViewCount || 0), 0),
    [portfolios],
  );

  if (loading) {
    return <PageLoading label="Loading Profile..." />;
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <img
              src={user.photoURL || 'https://placehold.co/128x128/0f172a/ffffff?text=PC'}
              alt={user.displayName || 'ProfileCraft user'}
              className="h-24 w-24 rounded-lg object-cover"
            />
            <div>
              <p className="text-sm font-bold uppercase text-emerald-700">User Profile</p>
              <h1 className="mt-2 text-3xl font-bold tracking-normal">{user.displayName}</h1>
              <p className="mt-1 text-slate-600">{user.email}</p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-3">
          <article className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-bold text-slate-500">Total Portfolios</p>
            <p className="mt-3 text-4xl font-bold">{portfolios.length}</p>
          </article>
          <article className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-bold text-slate-500">Total Downloads</p>
            <p className="mt-3 text-4xl font-bold">{totalDownloads}</p>
          </article>
          <article className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm font-bold text-slate-500">Most Used Theme</p>
            <p className="mt-3 text-xl font-bold">{mostUsedTheme(portfolios)}</p>
          </article>
        </div>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Insights</p>
          <h2 className="mt-2 text-xl font-bold text-slate-950">Recruiter Discovery</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <article className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Recruiter Searches</p>
              <p className="mt-2 text-3xl font-bold">{recruiterSearches}</p>
              <p className="mt-1 text-sm text-slate-600">Your portfolios appeared in recruiter searches.</p>
            </article>
            <article className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Recruiter Profile Views</p>
              <p className="mt-2 text-3xl font-bold">{recruiterViews}</p>
              <p className="mt-1 text-sm text-slate-600">Recruiters opened your public portfolio profile.</p>
            </article>
          </div>
        </section>
      </section>
    </main>
  );
}
