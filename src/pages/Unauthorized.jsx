import { Link } from 'react-router-dom';

export default function Unauthorized() {
  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 px-5 text-center text-slate-950">
      <section className="max-w-lg rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-sm font-bold uppercase text-red-700">Unauthorized Page</p>
        <h1 className="mt-3 text-3xl font-bold tracking-normal">Access denied</h1>
        <p className="mt-3 text-slate-600">You do not have permission to view this portfolio.</p>
        <Link className="mt-6 inline-flex rounded-lg bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950" to="/dashboard">
          Go to Dashboard
        </Link>
      </section>
    </main>
  );
}
