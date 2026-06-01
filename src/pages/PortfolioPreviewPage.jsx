import { useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import Button from '../components/Button';
import ConfirmationModal from '../components/ConfirmationModal';
import DownloadInstructions from '../components/DownloadInstructions';
import ExportHistory from '../components/ExportHistory';
import ExportStatus from '../components/ExportStatus';
import GenerationLoader from '../components/GenerationLoader';
import LoadingScreen from '../components/LoadingScreen';
import PortfolioAdvisorPanel from '../components/PortfolioAdvisorPanel';
import PublishPortfolioPanel from '../components/PublishPortfolioPanel';
import PortfolioPreview from '../components/PortfolioPreview';
import RequestReviewPanel from '../components/RequestReviewPanel';
import { analyzePortfolio, improvePortfolioContent } from '../services/advisorApi';
import { downloadBlob, exportPortfolioSource } from '../services/exportApi';
import { generatePortfolioContent } from '../services/generationApi';
import {
  getGeneratedPortfolio,
  incrementGeneratedPortfolioMetric,
  updateGeneratedPortfolio,
} from '../services/generatedPortfolios';
import { savePortfolioAnalysis } from '../services/portfolioAdvisor';
import { incrementPortfolioExport, savePortfolioExport } from '../services/portfolioExports';
import { createReviewRequest } from '../services/collaboration';
import {
  defaultPortfolioSlug,
  publishPortfolio,
  publicPortfolioUrl,
  recordPortfolioShare,
  slugify,
} from '../services/publishing';
import useAuth from '../hooks/useAuth';
import useNotifications from '../hooks/useNotifications';
import { downloadAdvisorReport } from '../utils/advisorReport';
import { downloadQrPng } from '../utils/qrCode';

export default function PortfolioPreviewPage() {
  const { portfolioId } = useParams();
  const { user } = useAuth();
  const { notify } = useNotifications();
  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('idle');
  const [exportError, setExportError] = useState('');
  const [exportRecord, setExportRecord] = useState(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);
  const [updatePublishedVersion, setUpdatePublishedVersion] = useState(true);
  const [publishPanelOpen, setPublishPanelOpen] = useState(false);
  const [publishSlug, setPublishSlug] = useState('');
  const [visibility, setVisibility] = useState('public');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishError, setPublishError] = useState('');
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [targetRole, setTargetRole] = useState('AI Engineer');
  const [analysis, setAnalysis] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isImproving, setIsImproving] = useState(false);
  const [advisorError, setAdvisorError] = useState('');
  const [reviewPanelOpen, setReviewPanelOpen] = useState(false);
  const [reviewer, setReviewer] = useState({
    reviewerName: '',
    reviewerEmail: '',
    reviewerRole: 'Mentor',
  });
  const [reviewLink, setReviewLink] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [isSendingReview, setIsSendingReview] = useState(false);
  const shareSlug = slugify(publishSlug) || portfolio?.id;
  const canSharePublishedPortfolio =
    Boolean(portfolio?.publishedUrl) &&
    portfolio?.slug === shareSlug &&
    portfolio?.visibility === visibility &&
    visibility !== 'private';

  useEffect(() => {
    async function loadPortfolio() {
      try {
        const generatedPortfolio = await getGeneratedPortfolio(portfolioId);
        setPortfolio(generatedPortfolio);
        setPublishSlug(generatedPortfolio.slug || defaultPortfolioSlug(generatedPortfolio));
        setVisibility(generatedPortfolio.visibility || 'public');
        setAnalysis(generatedPortfolio.advisorAnalysis || null);
        setTargetRole(generatedPortfolio.advisorAnalysis?.targetRole || 'AI Engineer');
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    }

    loadPortfolio();
  }, [portfolioId]);

  const handleRegenerate = async () => {
    if (!portfolio?.sourceDraft) return;

    setError('');
    setIsRegenerating(true);

    try {
      const generation = await generatePortfolioContent(portfolio.sourceDraft);
      const nextPortfolio = {
        ...portfolio,
        portfolioData: generation.portfolioData,
        generatedContent: generation.generatedContent,
        model: generation.model,
      };

      await updateGeneratedPortfolio(portfolio.id, {
        portfolioData: generation.portfolioData,
        generatedContent: generation.generatedContent,
        model: generation.model,
        regeneratedAt: new Date().toISOString(),
        ...(updatePublishedVersion && portfolio.slug
          ? {
              publishedPortfolioData: generation.portfolioData,
              publishedGeneratedContent: generation.generatedContent,
              lastPublishedAt: new Date().toISOString(),
            }
          : {}),
      });
      setPortfolio({
        ...nextPortfolio,
        ...(updatePublishedVersion && portfolio.slug
          ? {
              publishedPortfolioData: generation.portfolioData,
              publishedGeneratedContent: generation.generatedContent,
              lastPublishedAt: new Date().toISOString(),
            }
          : {}),
      });
    } catch (regenerateError) {
      setError(regenerateError.message || 'Portfolio generation failed.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handlePublish = async () => {
    setIsPublishing(true);
    setPublishError('');

    try {
      const nextPortfolio = await publishPortfolio(portfolio, publishSlug, visibility);
      setPortfolio(nextPortfolio);
      setPublishSlug(nextPortfolio.slug);
      setVisibility(nextPortfolio.visibility);
    } catch (publishFailure) {
      setPublishError(publishFailure.message || 'Unable to publish portfolio.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopyPublishedLink = async () => {
    if (!canSharePublishedPortfolio) return;

    const url = publicPortfolioUrl(shareSlug);
    await window.navigator.clipboard.writeText(url);
    if (portfolio?.id) {
      await recordPortfolioShare(portfolio.id);
      setPortfolio((current) => ({ ...current, shareCount: (current.shareCount || 0) + 1 }));
    }
  };

  const handleOpenPublishedPortfolio = async () => {
    if (!canSharePublishedPortfolio) return;

    const url = publicPortfolioUrl(shareSlug);
    if (portfolio?.id) {
      await recordPortfolioShare(portfolio.id);
      setPortfolio((current) => ({ ...current, shareCount: (current.shareCount || 0) + 1 }));
    }
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleDownloadQr = async () => {
    if (!canSharePublishedPortfolio) return;

    await downloadQrPng(
      publicPortfolioUrl(shareSlug),
      `${shareSlug}-qr.png`,
    );
  };

  const handleExport = async () => {
    if (!portfolio) return;

    setIsExporting(true);
    setExportStatus('exporting');
    setExportError('');

    try {
      const blob = await exportPortfolioSource(portfolio.id, portfolio);
      downloadBlob(blob, 'portfolio.zip');

      if (exportRecord?.id) {
        const nextDownloadCount = exportRecord.downloadCount + 1;
        await incrementPortfolioExport(exportRecord.id, nextDownloadCount);
        setExportRecord((currentRecord) => ({
          ...currentRecord,
          downloadCount: nextDownloadCount,
        }));
      } else {
        const record = {
          userId: user.uid,
          portfolioId: portfolio.id,
          theme: portfolio.theme,
        };
        const exportId = await savePortfolioExport(record);
        setExportRecord({
          id: exportId,
          ...record,
          downloadCount: 1,
        });
      }

      await incrementGeneratedPortfolioMetric(portfolio.id, 'downloadCount');
      setExportStatus('success');
    } catch (exportFailure) {
      setExportStatus('error');
      setExportError(exportFailure.message || 'Unable to generate source code package.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleAnalyzePortfolio = async () => {
    if (!portfolio) return;

    setAdvisorOpen(true);
    setAdvisorError('');
    setIsAnalyzing(true);

    try {
      const nextAnalysis = await analyzePortfolio(portfolio, targetRole);
      const storedAnalysis = {
        ...nextAnalysis,
        analysisDate: new Date().toISOString(),
      };
      await savePortfolioAnalysis(portfolio.id, storedAnalysis);
      setAnalysis(storedAnalysis);
      setPortfolio((current) => ({
        ...current,
        advisorAnalysis: storedAnalysis,
        portfolioScore: storedAnalysis.portfolioScore,
        atsScore: storedAnalysis.atsScore,
        roleMatchScore: storedAnalysis.roleMatchScore,
        recommendations: storedAnalysis.recommendations,
        analysisDate: storedAnalysis.analysisDate,
      }));
      notify('Portfolio analysis complete.');
    } catch (analysisFailure) {
      setAdvisorError(analysisFailure.message || 'Portfolio analysis failed.');
      notify('Portfolio analysis failed.', 'error');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleImprovePortfolio = async (improvementType) => {
    if (!portfolio) return;

    setAdvisorError('');
    setIsImproving(true);

    try {
      const improvement = await improvePortfolioContent(portfolio, improvementType, targetRole);
      const updates = improvement.portfolioDataUpdates || {};
      const nextPortfolioData = {
        ...portfolio.portfolioData,
        ...updates,
      };

      await updateGeneratedPortfolio(portfolio.id, {
        portfolioData: nextPortfolioData,
        generatedContent: nextPortfolioData,
        advisorImprovementSummary: improvement.changeSummary || '',
      });
      setPortfolio((current) => ({
        ...current,
        portfolioData: nextPortfolioData,
        generatedContent: nextPortfolioData,
        advisorImprovementSummary: improvement.changeSummary || '',
      }));
      notify('Portfolio content improved.');
    } catch (improvementFailure) {
      setAdvisorError(improvementFailure.message || 'Portfolio improvement failed.');
      notify('Portfolio improvement failed.', 'error');
    } finally {
      setIsImproving(false);
    }
  };

  const handleCreateReviewRequest = async () => {
    if (!reviewer.reviewerName.trim() || !reviewer.reviewerEmail.trim()) {
      setReviewError('Reviewer name and email are required.');
      return;
    }

    setIsSendingReview(true);
    setReviewError('');

    try {
      const request = await createReviewRequest(portfolio, reviewer);
      setReviewLink(request.reviewLink);
      notify('Review Request Sent');
    } catch (requestError) {
      setReviewError(requestError.message || 'Unable to create review request.');
      notify('Unable to create review request.', 'error');
    } finally {
      setIsSendingReview(false);
    }
  };

  if (!portfolioId) {
    return <Navigate to="/portfolio/generate" replace />;
  }

  if (loading) {
    return <LoadingScreen />;
  }

  if (isRegenerating) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 px-5 py-10 text-slate-950">
        <GenerationLoader activeStep={6} progress={94} />
      </main>
    );
  }

  if (error && !portfolio) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-slate-950">
        <section className="w-full max-w-xl rounded-lg border border-red-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-3xl font-bold tracking-normal">Portfolio generation failed.</h1>
          <p className="mt-3 text-sm leading-6 text-red-700">{error}</p>
          <Button className="mt-6" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </section>
      </main>
    );
  }

  if (portfolio.userId !== user.uid) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <>
      {error ? (
        <div className="bg-red-50 px-5 py-3 text-center text-sm font-medium text-red-700">{error}</div>
      ) : null}
      <ExportStatus status={exportStatus} error={exportError} onDownloadAgain={handleExport} />
      <DownloadInstructions visible={exportStatus === 'success'} />
      <ExportHistory exportRecord={exportRecord} />
      <PortfolioPreview
        portfolio={portfolio}
        onRegenerate={() => {
          setUpdatePublishedVersion(true);
          setConfirmRegenerate(true);
        }}
        isRegenerating={isRegenerating}
        onExport={handleExport}
        isExporting={isExporting}
        onPublish={() => setPublishPanelOpen(true)}
        onAnalyze={() => {
          setAdvisorOpen(true);
          if (!analysis) {
            handleAnalyzePortfolio();
          }
        }}
        onRequestReview={() => setReviewPanelOpen(true)}
      />
      {advisorOpen ? (
        <PortfolioAdvisorPanel
          analysis={analysis}
          targetRole={targetRole}
          isAnalyzing={isAnalyzing}
          isImproving={isImproving}
          advisorError={advisorError}
          onTargetRoleChange={setTargetRole}
          onAnalyze={handleAnalyzePortfolio}
          onImprove={handleImprovePortfolio}
          onDownloadReport={() => downloadAdvisorReport(portfolio, analysis)}
        />
      ) : null}
      <PublishPortfolioPanel
        open={publishPanelOpen}
        slug={publishSlug}
        visibility={visibility}
        publicUrl={publicPortfolioUrl(shareSlug)}
        isPublishing={isPublishing}
        publishError={publishError}
        canShare={canSharePublishedPortfolio}
        onSlugChange={(value) => setPublishSlug(slugify(value))}
        onVisibilityChange={setVisibility}
        onPublish={handlePublish}
        onCopy={handleCopyPublishedLink}
        onOpen={handleOpenPublishedPortfolio}
        onDownloadQr={handleDownloadQr}
        onClose={() => setPublishPanelOpen(false)}
      />
      <RequestReviewPanel
        open={reviewPanelOpen}
        reviewer={reviewer}
        reviewLink={reviewLink}
        isSending={isSendingReview}
        error={reviewError}
        onChange={(field, value) => setReviewer((current) => ({ ...current, [field]: value }))}
        onSubmit={handleCreateReviewRequest}
        onCopy={async () => {
          await window.navigator.clipboard.writeText(reviewLink);
          notify('Review link copied.');
        }}
        onClose={() => setReviewPanelOpen(false)}
      />
      <ConfirmationModal
        open={confirmRegenerate}
        title="Regenerate Portfolio"
        message={
          portfolio?.slug
            ? 'Regenerate AI content while preserving uploaded assets and selected theme? Choose whether to update the published version.'
            : 'Regenerate AI content while preserving uploaded assets and selected theme?'
        }
        confirmLabel="Regenerate"
        onCancel={() => setConfirmRegenerate(false)}
        onConfirm={() => {
          setConfirmRegenerate(false);
          handleRegenerate();
        }}
      >
        {portfolio?.slug ? (
          <div>
            <p className="text-sm font-bold text-slate-950">Update Published Version?</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {[
                [true, 'Yes'],
                [false, 'No'],
              ].map(([value, label]) => (
                <label
                  key={label}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm font-semibold ${
                    updatePublishedVersion === value
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    className="h-4 w-4 accent-emerald-600"
                    checked={updatePublishedVersion === value}
                    onChange={() => setUpdatePublishedVersion(value)}
                  />
                  {label}
                </label>
              ))}
            </div>
          </div>
        ) : null}
      </ConfirmationModal>
    </>
  );
}
