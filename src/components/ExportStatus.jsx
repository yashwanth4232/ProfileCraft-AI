import Button from './Button';

export default function ExportStatus({ status, error, onDownloadAgain }) {
  if (status === 'idle' || status === 'exporting') return null;

  if (status === 'error') {
    return (
      <section className="border-b border-red-200 bg-red-50 px-5 py-4 text-center">
        <p className="font-bold text-red-800">Unable to generate source code package.</p>
        {error ? <p className="mt-1 text-sm text-red-700">{error}</p> : null}
        <Button className="mt-3" onClick={onDownloadAgain}>
          Retry Export
        </Button>
      </section>
    );
  }

  return (
    <section className="border-b border-emerald-200 bg-emerald-50 px-5 py-4 text-center">
      <p className="font-bold text-emerald-900">🎉 Portfolio Package Ready</p>
      <div className="mt-3 flex justify-center gap-3">
        <Button onClick={onDownloadAgain}>Download Again</Button>
        <a
          href="#portfolio-preview"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-emerald-300 bg-white px-5 py-3 text-sm font-semibold text-emerald-900 transition hover:bg-emerald-100"
        >
          View Portfolio
        </a>
      </div>
    </section>
  );
}
