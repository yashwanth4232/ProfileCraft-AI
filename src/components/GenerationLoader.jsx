import { CheckCircle2, Loader2 } from 'lucide-react';
import { GENERATION_STEPS } from '../data/generationSteps';

export default function GenerationLoader({ activeStep, progress }) {
  return (
    <section className="w-full max-w-3xl rounded-lg border border-slate-200 bg-white p-8 shadow-sm">
      <div className="text-center">
        <span className="text-4xl" aria-hidden="true">
          🚀
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-normal text-slate-950">Hold Tight!</h1>
        <p className="mt-2 text-lg font-semibold text-slate-700">Generating Your Portfolio...</p>
      </div>

      <div className="mt-8 h-3 overflow-hidden rounded-full bg-slate-200">
        <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${progress}%` }} />
      </div>

      <div className="mt-6 grid gap-3">
        {GENERATION_STEPS.map((step, index) => {
          const isComplete = index <= activeStep;
          const isActive = index === activeStep;

          return (
            <div
              key={step}
              className={`flex items-center gap-3 rounded-lg p-4 ${
                isComplete ? 'bg-emerald-50 text-emerald-950' : 'bg-slate-50 text-slate-500'
              }`}
            >
              {isActive ? (
                <Loader2 className="h-5 w-5 animate-spin text-emerald-700" aria-hidden="true" />
              ) : (
                <CheckCircle2
                  className={`h-5 w-5 ${isComplete ? 'text-emerald-600' : 'text-slate-300'}`}
                  aria-hidden="true"
                />
              )}
              <span className="text-sm font-semibold">{step}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
