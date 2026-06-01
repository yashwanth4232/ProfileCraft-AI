export default function AppFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white px-5 py-8 text-slate-600">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="font-bold text-slate-950">ProfileCraft AI</p>
        <nav className="flex flex-wrap gap-4">
          <a href="/" className="hover:text-slate-950">About</a>
          <a href="/" className="hover:text-slate-950">Privacy Policy</a>
          <a href="/" className="hover:text-slate-950">Terms</a>
          <a href="/" className="hover:text-slate-950">Contact</a>
        </nav>
      </div>
    </footer>
  );
}
