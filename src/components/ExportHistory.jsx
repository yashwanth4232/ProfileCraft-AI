export default function ExportHistory({ exportRecord }) {
  if (!exportRecord) return null;

  return (
    <section className="border-b border-slate-200 bg-slate-50 px-5 py-3 text-center text-sm text-slate-600">
      Export saved to history. Downloads this session: {exportRecord.downloadCount}
    </section>
  );
}
