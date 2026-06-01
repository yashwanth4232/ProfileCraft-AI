import { Calendar, Download, Eye, RefreshCcw, Trash2 } from 'lucide-react';
import Button from './Button';
import { PORTFOLIO_THEMES } from '../data/portfolioThemes';
import { formatDate, portfolioName, themeName } from '../utils/formatters';

export default function PortfolioCard({ portfolio, onView, onDownload, onRegenerate, onDelete }) {
  const name = portfolioName(portfolio);
  const theme = themeName(portfolio.theme, PORTFOLIO_THEMES);

  return (
    <article className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
      <div className="grid h-36 place-items-center rounded-lg bg-slate-950 text-center text-white">
        <div>
          <p className="text-sm font-bold text-emerald-300">{theme}</p>
          <p className="mt-2 text-xl font-bold">{name}</p>
        </div>
      </div>
      <h2 className="mt-5 text-xl font-bold text-slate-950">{name}</h2>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold text-emerald-700">{theme}</p>
        <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">
          {portfolio.status || (portfolio.slug ? 'Published' : 'Draft')}
        </span>
      </div>
      <div className="mt-4 space-y-2 text-sm text-slate-600">
        <p className="flex items-center gap-2">
          <Calendar className="h-4 w-4" aria-hidden="true" />
          Created {formatDate(portfolio.createdAt)}
        </p>
        <p>Last updated {formatDate(portfolio.updatedAt || portfolio.regeneratedAt || portfolio.createdAt)}</p>
        <p>Views {portfolio.viewCount || 0} - Shares {portfolio.shareCount || 0}</p>
        {portfolio.portfolioScore ? (
          <p>
            Advisor Score {portfolio.portfolioScore}/100 - ATS {portfolio.atsScore || 0}/100
          </p>
        ) : null}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button variant="ghost" onClick={onView}>
          <Eye className="h-4 w-4" aria-hidden="true" />
          View
        </Button>
        <Button variant="ghost" onClick={onDownload}>
          <Download className="h-4 w-4" aria-hidden="true" />
          Download
        </Button>
        <Button variant="ghost" onClick={onRegenerate}>
          <RefreshCcw className="h-4 w-4" aria-hidden="true" />
          Regenerate
        </Button>
        <Button variant="ghost" className="text-red-700 hover:bg-red-50" onClick={onDelete}>
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          Delete
        </Button>
      </div>
    </article>
  );
}
