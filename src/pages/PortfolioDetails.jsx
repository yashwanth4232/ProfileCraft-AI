import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Button from '../components/Button';
import ConfirmationModal from '../components/ConfirmationModal';
import ExportButton from '../components/ExportButton';
import PageLoading from '../components/PageLoading';
import useAuth from '../hooks/useAuth';
import usePortfolioExport from '../hooks/usePortfolioExport';
import usePortfolioRegeneration from '../hooks/usePortfolioRegeneration';
import useNotifications from '../hooks/useNotifications';
import { PORTFOLIO_THEMES } from '../data/portfolioThemes';
import { getGeneratedPortfolio } from '../services/generatedPortfolios';
import { deletePortfolioBundle } from '../services/portfolioManagement';
import { listPortfolioExportsByPortfolio } from '../services/portfolioExports';
import { formatDate, portfolioName, themeName } from '../utils/formatters';

function assetCount(portfolio) {
  const assets = portfolio.assets || {};
  const assetTotal = Object.values(assets).reduce(
    (total, files) => total + (Array.isArray(files) ? files.length : 0),
    0,
  );
  return assetTotal + (portfolio.testimonials?.files?.length || 0);
}

export default function PortfolioDetails() {
  const { portfolioId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useNotifications();
  const { exportPortfolio, isExporting } = usePortfolioExport(user);
  const { regeneratePortfolio, isRegenerating } = usePortfolioRegeneration();
  const [portfolio, setPortfolio] = useState(null);
  const [exports, setExports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalAction, setModalAction] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadDetails() {
      try {
        const [portfolioData, exportHistory] = await Promise.all([
          getGeneratedPortfolio(portfolioId),
          listPortfolioExportsByPortfolio(portfolioId),
        ]);
        setPortfolio(portfolioData);
        setExports(exportHistory);
      } catch {
        notify('Unable to load portfolio.', 'error');
      } finally {
        setLoading(false);
      }
    }

    loadDetails();
  }, [notify, portfolioId]);

  const totalDownloads = useMemo(
    () => exports.reduce((total, exportRecord) => total + (exportRecord.downloadCount || 0), 0),
    [exports],
  );

  const handleRegenerate = async () => {
    try {
      const nextPortfolio = await regeneratePortfolio(portfolio);
      setPortfolio(nextPortfolio);
      setModalAction('');
    } catch {
      setModalAction('');
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);

    try {
      await deletePortfolioBundle(portfolio.id, portfolio.sourceDraftId);
      notify('Portfolio Deleted');
      navigate('/my-portfolios');
    } catch {
      notify('Unable to delete portfolio.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownload = async () => {
    const didExport = await exportPortfolio(portfolio);
    if (didExport) {
      try {
        const [portfolioData, exportHistory] = await Promise.all([
          getGeneratedPortfolio(portfolio.id),
          listPortfolioExportsByPortfolio(portfolio.id),
        ]);
        setPortfolio(portfolioData);
        setExports(exportHistory);
      } catch {
        notify('Download completed, but export history could not be refreshed.', 'error');
      }
    }
  };

  if (loading) {
    return <PageLoading label="Loading Portfolio..." />;
  }

  if (!portfolio) {
    return <Navigate to="/server-error" replace />;
  }

  if (portfolio.userId !== user.uid) {
    return <Navigate to="/unauthorized" replace />;
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <section className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        <Link to="/my-portfolios" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-950">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          My Portfolios
        </Link>
        <div className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Information</p>
              <h1 className="mt-2 text-3xl font-bold tracking-normal">{portfolioName(portfolio)}</h1>
              <p className="mt-2 text-slate-600">{portfolio.portfolioData?.hero?.subheadline}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button onClick={() => navigate(`/portfolio/preview/${portfolio.id}`)}>View Portfolio</Button>
              <ExportButton onExport={handleDownload} isExporting={isExporting} />
              <Button variant="ghost" onClick={() => setModalAction('regenerate')}>Regenerate Portfolio</Button>
              <Button variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => setModalAction('delete')}>
                Delete Portfolio
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-4">
          <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">Selected Theme</p>
            <p className="mt-2 text-lg font-bold">{themeName(portfolio.theme, PORTFOLIO_THEMES)}</p>
          </article>
          <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">Readiness Score</p>
            <p className="mt-2 text-lg font-bold">
              {portfolio.sourceDraft?.readinessScore || portfolio.sourceDraft?.completenessScore || 0}%
            </p>
          </article>
          <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">Assets Uploaded</p>
            <p className="mt-2 text-lg font-bold">{assetCount(portfolio)}</p>
          </article>
          <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-bold text-slate-500">Total Downloads</p>
            <p className="mt-2 text-lg font-bold">{portfolio.downloadCount || totalDownloads}</p>
          </article>
        </div>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Publishing</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Status</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {portfolio.status || (portfolio.slug ? 'Published' : 'Draft')}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4 md:col-span-2">
              <p className="text-sm font-bold text-slate-500">Public URL</p>
              <p className="mt-2 break-all text-sm font-semibold text-slate-900">
                {portfolio.publishedUrl || 'Not published'}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Views / Shares</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {portfolio.viewCount || 0} / {portfolio.shareCount || 0}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xl font-bold">AI Advisor</h2>
            <Button variant="ghost" onClick={() => navigate(`/portfolio/preview/${portfolio.id}`)}>
              Analyze Portfolio
            </Button>
          </div>
          {portfolio.advisorAnalysis ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <article className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Portfolio Score</p>
                <p className="mt-2 text-2xl font-bold">{portfolio.portfolioScore || 0}/100</p>
              </article>
              <article className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">ATS Score</p>
                <p className="mt-2 text-2xl font-bold">{portfolio.atsScore || 0}/100</p>
              </article>
              <article className="rounded-lg bg-slate-50 p-4">
                <p className="text-sm font-bold text-slate-500">Role Match</p>
                <p className="mt-2 text-2xl font-bold">{portfolio.roleMatchScore || 0}%</p>
              </article>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-600">No AI advisor review yet.</p>
          )}
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Portfolio Dates</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Created Date</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{formatDate(portfolio.createdAt)}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm font-bold text-slate-500">Last Updated Date</p>
              <p className="mt-2 text-sm font-semibold text-slate-900">
                {formatDate(portfolio.updatedAt || portfolio.regeneratedAt || portfolio.createdAt)}
              </p>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold">Export History</h2>
          <div className="mt-4 grid gap-3">
            {exports.length ? (
              exports.map((exportRecord) => (
                <article key={exportRecord.id} className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700">
                  Exported {formatDate(exportRecord.exportDate)} - Downloads: {exportRecord.downloadCount || 0}
                </article>
              ))
            ) : (
              <p className="text-sm text-slate-600">No exports yet.</p>
            )}
          </div>
        </section>
      </section>

      <ConfirmationModal
        open={modalAction === 'regenerate'}
        title="Regenerate Portfolio"
        message="Regenerate AI content while preserving uploaded assets and selected theme?"
        confirmLabel={isRegenerating ? 'Regenerating...' : 'Regenerate'}
        disabled={isRegenerating}
        onCancel={() => setModalAction('')}
        onConfirm={handleRegenerate}
      />
      <ConfirmationModal
        open={modalAction === 'delete'}
        title="Delete Portfolio"
        message="Are you sure you want to delete this portfolio?"
        confirmLabel={isDeleting ? 'Deleting...' : 'Delete'}
        destructive
        disabled={isDeleting}
        onCancel={() => setModalAction('')}
        onConfirm={handleDelete}
      />
    </main>
  );
}
