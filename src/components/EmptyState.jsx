import { Sparkles } from 'lucide-react';
import Button from './Button';

export default function EmptyState({ onCreate }) {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-10 text-center shadow-sm">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-lg bg-emerald-100 text-emerald-700">
        <Sparkles className="h-7 w-7" aria-hidden="true" />
      </span>
      <h2 className="mt-5 text-2xl font-bold text-slate-950">No portfolios found.</h2>
      <p className="mt-2 text-slate-600">Create your first AI-powered portfolio.</p>
      <Button className="mt-6" onClick={onCreate}>
        Create Portfolio
      </Button>
    </section>
  );
}
