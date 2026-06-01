import { BrainCircuit, MessageSquarePlus, RefreshCcw, Rocket } from 'lucide-react';
import Button from './Button';
import ExportButton from './ExportButton';
import PortfolioRenderer from './PortfolioRenderer';

export default function PortfolioPreview({
  portfolio,
  onRegenerate,
  isRegenerating,
  onExport,
  isExporting,
  onPublish,
  onAnalyze,
  onRequestReview,
}) {
  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-white px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Generated Successfully</p>
            <h1 className="mt-1 text-2xl font-bold tracking-normal">Live Portfolio Preview</h1>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Status: {portfolio.status || (portfolio.slug ? 'Published' : 'Draft')}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href="#portfolio-preview"
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-400 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300"
            >
              View Portfolio
            </a>
            <Button onClick={onPublish}>
              <Rocket className="h-4 w-4" aria-hidden="true" />
              Publish Portfolio
            </Button>
            <Button variant="ghost" onClick={onAnalyze}>
              <BrainCircuit className="h-4 w-4" aria-hidden="true" />
              Analyze Portfolio
            </Button>
            <Button variant="ghost" onClick={onRequestReview}>
              <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
              Request Review
            </Button>
            <ExportButton onExport={onExport} isExporting={isExporting} />
            <Button onClick={onRegenerate} disabled={isRegenerating}>
              <RefreshCcw className="h-4 w-4" aria-hidden="true" />
              Regenerate Portfolio
            </Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-6 sm:px-8">
        <div
          id="portfolio-preview"
          className="h-[78vh] overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-sm"
        >
          <PortfolioRenderer portfolio={portfolio} />
        </div>
      </section>
    </main>
  );
}
