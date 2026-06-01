import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BriefcaseBusiness, FolderKanban, LogOut, MessageSquareText, Sparkles, UserRound } from 'lucide-react';
import Button from '../components/Button';
import PageLoading from '../components/PageLoading';
import useAuth from '../hooks/useAuth';
import { PORTFOLIO_THEMES } from '../data/portfolioThemes';
import { listGeneratedPortfolios } from '../services/generatedPortfolios';
import { listPortfolioExports } from '../services/portfolioExports';
import { portfolioName, formatDate, themeName } from '../utils/formatters';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [portfolios, setPortfolios] = useState([]);
  const [exports, setExports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadPortfolios() {
      try {
        const [portfolioData, exportData] = await Promise.all([
          listGeneratedPortfolios(user.uid),
          listPortfolioExports(user.uid),
        ]);
        setPortfolios(portfolioData);
        setExports(exportData);
      } catch {
        setPortfolios([]);
        setExports([]);
      } finally {
        setLoading(false);
      }
    }

    loadPortfolios();
  }, [user.uid]);

  const recentActivity = useMemo(() => {
    const portfolioActions = portfolios.flatMap((portfolio) => {
      const actions = [
        {
          id: `${portfolio.id}-created`,
          label: 'Portfolio Generated',
          name: portfolioName(portfolio),
          date: formatDate(portfolio.createdAt),
          time: portfolio.createdAt?.toMillis?.() || new Date(portfolio.createdAt || 0).getTime(),
        },
      ];

      if (portfolio.regeneratedAt) {
        actions.push({
          id: `${portfolio.id}-updated`,
          label: 'Portfolio Updated',
          name: portfolioName(portfolio),
          date: formatDate(portfolio.updatedAt || portfolio.regeneratedAt),
          time: portfolio.updatedAt?.toMillis?.() || new Date(portfolio.regeneratedAt || 0).getTime(),
        });
      }

      return actions;
    });

    const downloadActions = exports.map((exportRecord) => {
      const portfolio = portfolios.find((item) => item.id === exportRecord.portfolioId);
      return {
        id: `${exportRecord.id}-downloaded`,
        label: 'Portfolio Downloaded',
        name: portfolio ? portfolioName(portfolio) : themeName(exportRecord.theme, PORTFOLIO_THEMES),
        date: formatDate(exportRecord.exportDate),
        time: exportRecord.exportDate?.toMillis?.() || 0,
      };
    });

    return [...portfolioActions, ...downloadActions]
      .sort((first, second) => second.time - first.time)
      .slice(0, 3);
  }, [exports, portfolios]);

  const analytics = useMemo(
    () => ({
      views: portfolios.reduce((total, portfolio) => total + (portfolio.viewCount || 0), 0),
      visitors: portfolios.reduce((total, portfolio) => total + (portfolio.uniqueVisitorCount || 0), 0),
      downloads: exports.reduce((total, exportRecord) => total + (exportRecord.downloadCount || 0), 0),
      shares: portfolios.reduce((total, portfolio) => total + (portfolio.shareCount || 0), 0),
      recruiterSearches: portfolios.reduce((total, portfolio) => total + (portfolio.recruiterSearchCount || 0), 0),
      recruiterViews: portfolios.reduce((total, portfolio) => total + (portfolio.recruiterViewCount || 0), 0),
    }),
    [exports, portfolios],
  );

  const publishedPortfolios = useMemo(
    () => portfolios.filter((portfolio) => portfolio.slug || portfolio.status === 'Published'),
    [portfolios],
  );

  const latestInsight = useMemo(
    () =>
      portfolios
        .filter((portfolio) => portfolio.analysisDate || portfolio.advisorAnalysis)
        .sort((first, second) => {
          const firstTime = first.analysisDate?.toMillis?.() || new Date(first.analysisDate || 0).getTime();
          const secondTime = second.analysisDate?.toMillis?.() || new Date(second.analysisDate || 0).getTime();
          return secondTime - firstTime;
        })[0],
    [portfolios],
  );

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (loading) {
    return <PageLoading label="Loading Dashboard..." />;
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-400 text-slate-950">
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-bold">ProfileCraft AI</span>
          </div>
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </Button>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <img
                src={user?.photoURL || 'https://placehold.co/96x96/0f172a/ffffff?text=PC'}
                alt={user?.displayName || 'ProfileCraft user'}
                className="h-20 w-20 rounded-lg object-cover"
              />
              <div>
                <p className="text-sm font-semibold uppercase text-emerald-700">Welcome back</p>
                <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{user?.displayName}</h1>
                <p className="mt-1 text-slate-600">{user?.email}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <button
            className="rounded-lg border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            onClick={() => navigate('/portfolio/create')}
          >
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
              <BriefcaseBusiness className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-bold">Create New Portfolio</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Start a new AI-assisted portfolio from your resume.
            </p>
          </button>

          <button
            className="rounded-lg border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            onClick={() => navigate('/my-portfolios')}
          >
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-blue-100 text-blue-700">
              <FolderKanban className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-bold">My Portfolios</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              View and manage portfolios generated with ProfileCraft AI.
            </p>
          </button>

          <button
            className="rounded-lg border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:col-span-2"
            onClick={() => navigate('/profile')}
          >
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-slate-100 text-slate-700">
              <UserRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-bold">Profile & Stats</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Review your account, total portfolios, downloads, and most used theme.
            </p>
          </button>

          <button
            className="rounded-lg border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:shadow-lg sm:col-span-2"
            onClick={() => navigate('/collaboration')}
          >
            <span className="grid h-12 w-12 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
              <MessageSquareText className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-5 text-xl font-bold">Collaboration Reviews</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Manage review requests, human feedback, version history, and applied suggestions.
            </p>
          </button>
        </div>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Analytics</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['Portfolio Views', analytics.views],
              ['Unique Visitors', analytics.visitors],
              ['Downloads', analytics.downloads],
              ['Shares', analytics.shares],
              ['Recruiter Searches', analytics.recruiterSearches],
              ['Recruiter Views', analytics.recruiterViews],
            ].map(([label, value]) => (
              <article key={label} className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">{label}</p>
                <p className="mt-2 text-3xl font-bold text-slate-950">{value}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Insights</p>
              <h2 className="mt-2 text-xl font-bold">Latest AI Advisor Scores</h2>
            </div>
            {latestInsight ? (
              <Button variant="ghost" onClick={() => navigate(`/portfolio/preview/${latestInsight.id}`)}>
                Open Advisor
              </Button>
            ) : null}
          </div>
          {latestInsight ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {[
                ['Latest Portfolio Score', latestInsight.portfolioScore || 0, '/100'],
                ['ATS Score', latestInsight.atsScore || 0, '/100'],
                ['Role Match Score', latestInsight.roleMatchScore || 0, '%'],
              ].map(([label, value, suffix]) => (
                <article key={label} className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm font-bold text-slate-500">{label}</p>
                  <p className="mt-2 text-3xl font-bold text-slate-950">
                    {value}
                    <span className="text-base text-slate-500">{suffix}</span>
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-600">Analyze a portfolio to unlock AI advisor insights.</p>
          )}
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold">Published Portfolios</h2>
            <Button variant="ghost" onClick={() => navigate('/my-portfolios')}>Manage</Button>
          </div>
          <div className="mt-4 grid gap-3">
            {publishedPortfolios.length ? (
              publishedPortfolios.map((portfolio) => (
                <article key={portfolio.id} className="rounded-lg bg-slate-50 p-4">
                  <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-950">{portfolioName(portfolio)}</p>
                      <p className="mt-1 truncate text-sm text-slate-600">{portfolio.publishedUrl || 'Not published'}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-slate-600">
                      <span>Views {portfolio.viewCount || 0}</span>
                      <span>{portfolio.status || 'Published'}</span>
                      <Button
                        variant="ghost"
                        onClick={() => window.open(`/p/${portfolio.slug || portfolio.id}`, '_blank', 'noopener,noreferrer')}
                      >
                        View
                      </Button>
                      <Button variant="ghost" onClick={() => navigate(`/portfolio/${portfolio.id}`)}>Edit</Button>
                      <Button variant="ghost" onClick={() => navigate(`/portfolio/preview/${portfolio.id}`)}>Republish</Button>
                      <Button variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => navigate(`/portfolio/${portfolio.id}`)}>
                        Delete
                      </Button>
                    </div>
                  </div>
                </article>
              ))
            ) : (
              <p className="text-sm text-slate-600">No published portfolios yet.</p>
            )}
          </div>
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Recent Actions</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {recentActivity.length ? (
              recentActivity.map((activity) => (
                <article key={activity.id} className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm font-bold text-slate-950">{activity.label}</p>
                  <p className="mt-1 truncate text-sm text-slate-600">{activity.name}</p>
                  <p className="mt-2 text-xs font-semibold text-emerald-700">{activity.date}</p>
                </article>
              ))
            ) : (
              <p className="text-sm text-slate-600">No recent actions yet.</p>
            )}
          </div>
        </section>
      </section>
    </main>
  );
}
