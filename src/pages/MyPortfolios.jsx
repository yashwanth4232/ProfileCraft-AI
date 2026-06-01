import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ConfirmationModal from '../components/ConfirmationModal';
import EmptyState from '../components/EmptyState';
import GlobalSearch from '../components/GlobalSearch';
import PageLoading from '../components/PageLoading';
import PortfolioCard from '../components/PortfolioCard';
import useAuth from '../hooks/useAuth';
import usePortfolioExport from '../hooks/usePortfolioExport';
import usePortfolioRegeneration from '../hooks/usePortfolioRegeneration';
import useNotifications from '../hooks/useNotifications';
import { PORTFOLIO_THEMES } from '../data/portfolioThemes';
import { deletePortfolioBundle } from '../services/portfolioManagement';
import { listGeneratedPortfolios } from '../services/generatedPortfolios';
import { listPortfolioExports } from '../services/portfolioExports';
import { formatDate, portfolioName, themeName } from '../utils/formatters';

export default function MyPortfolios() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useNotifications();
  const { exportPortfolio, isExporting } = usePortfolioExport(user);
  const { regeneratePortfolio, isRegenerating } = usePortfolioRegeneration();
  const [portfolios, setPortfolios] = useState([]);
  const [exports, setExports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedPortfolio, setSelectedPortfolio] = useState(null);
  const [modalAction, setModalAction] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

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
        notify('Unable to load portfolios.', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadPortfolios();
  }, [notify, user.uid]);

  const filteredPortfolios = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return portfolios;

    return portfolios.filter((portfolio) => {
      const fields = [
        portfolioName(portfolio),
        themeName(portfolio.theme, PORTFOLIO_THEMES),
        formatDate(portfolio.createdAt),
      ];

      return fields.some((field) => field.toLowerCase().includes(query));
    });
  }, [portfolios, search]);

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
      .slice(0, 4);
  }, [exports, portfolios]);

  const publishedPortfolios = useMemo(
    () => portfolios.filter((portfolio) => portfolio.slug || portfolio.status === 'Published'),
    [portfolios],
  );

  const confirmRegenerate = async () => {
    try {
      const nextPortfolio = await regeneratePortfolio(selectedPortfolio);
      setPortfolios((current) =>
        current.map((portfolio) => (portfolio.id === nextPortfolio.id ? nextPortfolio : portfolio)),
      );
      setModalAction('');
      setSelectedPortfolio(null);
    } catch {
      setModalAction('');
    }
  };

  const confirmDelete = async () => {
    setIsDeleting(true);

    try {
      await deletePortfolioBundle(selectedPortfolio.id, selectedPortfolio.sourceDraftId);
      setPortfolios((current) => current.filter((portfolio) => portfolio.id !== selectedPortfolio.id));
      setExports((current) => current.filter((exportRecord) => exportRecord.portfolioId !== selectedPortfolio.id));
      notify('Portfolio Deleted');
      setModalAction('');
      setSelectedPortfolio(null);
    } catch {
      notify('Unable to delete portfolio.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownload = async (portfolio) => {
    const didExport = await exportPortfolio(portfolio);
    if (didExport) {
      try {
        const [portfolioData, exportData] = await Promise.all([
          listGeneratedPortfolios(user.uid),
          listPortfolioExports(user.uid),
        ]);
        setPortfolios(portfolioData);
        setExports(exportData);
      } catch {
        notify('Download completed, but activity could not be refreshed.', 'error');
      }
    }
  };

  if (loading) {
    return <PageLoading label="Loading Dashboard..." />;
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Management</p>
            <h1 className="mt-2 text-3xl font-bold tracking-normal">My Portfolios</h1>
          </div>
          <button
            className="rounded-lg bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300"
            onClick={() => navigate('/portfolio/create')}
          >
            Create Portfolio
          </button>
        </div>

        <div className="mt-6">
          <GlobalSearch value={search} onChange={setSearch} />
        </div>

        {portfolios.length ? (
          <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Recent Actions</h2>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              {recentActivity.map((activity) => (
                <article key={activity.id} className="rounded-lg bg-slate-50 p-4">
                  <p className="text-sm font-bold text-slate-950">{activity.label}</p>
                  <p className="mt-1 truncate text-sm text-slate-600">{activity.name}</p>
                  <p className="mt-2 text-xs font-semibold text-emerald-700">{activity.date}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {publishedPortfolios.length ? (
          <section className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-bold">Published Portfolios</h2>
            <div className="mt-4 grid gap-3">
              {publishedPortfolios.map((portfolio) => (
                <article key={portfolio.id} className="rounded-lg bg-slate-50 p-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-950">{portfolioName(portfolio)}</p>
                      <p className="mt-1 truncate text-sm text-slate-600">
                        {portfolio.publishedUrl || 'Not published'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-600">
                      <span>Views {portfolio.viewCount || 0}</span>
                      <span>{portfolio.status || 'Published'}</span>
                      <button
                        className="rounded-lg px-3 py-2 hover:bg-white"
                        onClick={() => window.open(`/p/${portfolio.slug || portfolio.id}`, '_blank', 'noopener,noreferrer')}
                      >
                        View
                      </button>
                      <button className="rounded-lg px-3 py-2 hover:bg-white" onClick={() => navigate(`/portfolio/${portfolio.id}`)}>
                        Edit
                      </button>
                      <button className="rounded-lg px-3 py-2 hover:bg-white" onClick={() => navigate(`/portfolio/preview/${portfolio.id}`)}>
                        Republish
                      </button>
                      <button
                        className="rounded-lg px-3 py-2 text-red-700 hover:bg-red-50"
                        onClick={() => {
                          setSelectedPortfolio(portfolio);
                          setModalAction('delete');
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <div className="mt-6">
          {!portfolios.length ? (
            <EmptyState onCreate={() => navigate('/portfolio/create')} />
          ) : !filteredPortfolios.length ? (
            <section className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-sm">
              <h2 className="text-2xl font-bold text-slate-950">No matching portfolios found.</h2>
              <p className="mt-2 text-slate-600">Try searching by portfolio name, theme, or creation date.</p>
            </section>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredPortfolios.map((portfolio) => (
                <PortfolioCard
                  key={portfolio.id}
                  portfolio={portfolio}
                  onView={() => navigate(`/portfolio/${portfolio.id}`)}
                  onDownload={() => handleDownload(portfolio)}
                  onRegenerate={() => {
                    setSelectedPortfolio(portfolio);
                    setModalAction('regenerate');
                  }}
                  onDelete={() => {
                    setSelectedPortfolio(portfolio);
                    setModalAction('delete');
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <ConfirmationModal
        open={modalAction === 'regenerate'}
        title="Regenerate Portfolio"
        message="Regenerate AI content while keeping resume data, uploaded assets, and the selected theme?"
        confirmLabel={isRegenerating ? 'Regenerating...' : 'Regenerate'}
        disabled={isRegenerating}
        onCancel={() => setModalAction('')}
        onConfirm={confirmRegenerate}
      />
      <ConfirmationModal
        open={modalAction === 'delete'}
        title="Delete Portfolio"
        message="Are you sure you want to delete this portfolio?"
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete'}
        destructive
        disabled={isDeleting}
        onCancel={() => setModalAction('')}
        onConfirm={confirmDelete}
      />

      {isExporting ? <div className="fixed bottom-4 right-4 rounded-lg bg-slate-950 px-4 py-3 text-sm font-bold text-white">Preparing Download...</div> : null}
    </main>
  );
}
