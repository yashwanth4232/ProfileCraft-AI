export default function PageLoading({ label = 'Loading Dashboard...' }) {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-slate-950">
      <div className="rounded-lg border border-slate-200 bg-white px-6 py-5 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="h-3 w-3 animate-ping rounded-full bg-emerald-500" />
          <span className="text-sm font-bold text-slate-700">{label}</span>
        </div>
      </div>
    </main>
  );
}
