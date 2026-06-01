import { Copy, ExternalLink, QrCode, Rocket } from 'lucide-react';
import Button from './Button';
import { VISIBILITY_OPTIONS } from '../services/publishing';

const visibilityLabels = {
  public: 'Public',
  private: 'Private',
  unlisted: 'Unlisted',
};

export default function PublishPortfolioPanel({
  open,
  slug,
  visibility,
  publicUrl,
  isPublishing,
  publishError,
  canShare,
  onSlugChange,
  onVisibilityChange,
  onPublish,
  onCopy,
  onOpen,
  onDownloadQr,
  onClose,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-5 py-8">
      <section className="w-full max-w-2xl rounded-lg bg-white p-6 shadow-2xl">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm font-bold uppercase text-emerald-700">Publish Portfolio</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-950">
              {canShare ? 'Portfolio Published Successfully' : 'Publish Your Portfolio'}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {canShare
                ? 'Your shareable page is live. Copy the link, open it, or download a QR code.'
                : 'Create a shareable public page, choose visibility, and download a QR code after publishing.'}
            </p>
          </div>
          <button className="text-sm font-bold text-slate-500 hover:text-slate-950" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="mt-6 grid gap-5">
          <label className="block">
            <span className="text-sm font-bold text-slate-700">Custom URL Slug</span>
            <div className="mt-2 flex flex-col gap-2 rounded-lg border border-slate-300 bg-slate-50 p-3 sm:flex-row sm:items-center">
              <span className="text-sm font-semibold text-slate-500">profilecraft.ai/p/</span>
              <input
                value={slug}
                onChange={(event) => onSlugChange(event.target.value)}
                className="min-h-10 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                placeholder="yashwanth-ai"
              />
            </div>
          </label>

          <fieldset>
            <legend className="text-sm font-bold text-slate-700">Portfolio Visibility</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {VISIBILITY_OPTIONS.map((option) => (
                <label
                  key={option}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 text-sm font-semibold transition ${
                    visibility === option
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    className="h-4 w-4 accent-emerald-600"
                    checked={visibility === option}
                    onChange={() => onVisibilityChange(option)}
                  />
                  {visibilityLabels[option]}
                </label>
              ))}
            </div>
          </fieldset>

          {publishError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-semibold text-red-700">
              {publishError}
            </p>
          ) : null}

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-xs font-bold uppercase text-slate-500">Public URL</p>
            <p className="mt-2 break-all text-sm font-semibold text-slate-950">{publicUrl}</p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button onClick={onPublish} disabled={isPublishing}>
              <Rocket className="h-4 w-4" aria-hidden="true" />
              {isPublishing ? 'Publishing...' : 'Publish Portfolio'}
            </Button>
            <Button variant="ghost" onClick={onCopy} disabled={!canShare}>
              <Copy className="h-4 w-4" aria-hidden="true" />
              Copy Link
            </Button>
            <Button variant="ghost" onClick={onOpen} disabled={!canShare}>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              Open Portfolio
            </Button>
            <Button variant="ghost" onClick={onDownloadQr} disabled={!canShare}>
              <QrCode className="h-4 w-4" aria-hidden="true" />
              Download QR Code
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
