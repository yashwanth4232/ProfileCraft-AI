export default function PortfolioProgress({ score }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase text-emerald-700">Portfolio Completeness</p>
          <h2 className="mt-2 text-xl font-bold text-slate-950">{score}% Complete</h2>
        </div>
        <span className="text-3xl font-bold text-emerald-700">{score}%</span>
      </div>
      <div className="mt-5 h-3 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${score}%` }} />
      </div>
    </section>
  );
}
