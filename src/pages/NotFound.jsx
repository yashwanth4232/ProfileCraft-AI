import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-center text-slate-950">
      <section className="max-w-lg rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-bold uppercase text-emerald-700">404 Page</p>
        <h1 className="mt-3 text-3xl font-bold tracking-normal">Page not found</h1>
        <p className="mt-3 text-slate-600">The page you are looking for does not exist.</p>
        <Link className="mt-6 inline-flex rounded-lg bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950" to="/dashboard">
          Go to Dashboard
        </Link>
      </section>
    </main>
  );
}
