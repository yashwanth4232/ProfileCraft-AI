import { CheckCircle2, Loader2 } from 'lucide-react';

const steps = ['Extracting Content', 'Detecting Skills', 'Validating Sections', 'Calculating Readiness Score'];

export default function LoadingAnalysis() {
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-700" aria-hidden="true" />
        <h2 className="text-xl font-bold text-slate-950">Analyzing Resume...</h2>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {steps.map((step) => (
          <div key={step} className="flex items-center gap-3 rounded-lg bg-slate-50 p-4">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <span className="text-sm font-semibold text-slate-700">{step}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
