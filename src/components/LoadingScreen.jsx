export default function LoadingScreen() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-950 text-white">
      <div className="flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 px-5 py-4">
        <span className="h-3 w-3 animate-ping rounded-full bg-emerald-400" />
        <span className="text-sm font-medium text-slate-200">Loading ProfileCraft AI</span>
      </div>
    </main>
  );
}
