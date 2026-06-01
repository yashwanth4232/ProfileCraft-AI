import { CheckCircle2, XCircle } from 'lucide-react';

function SectionStatus({ label, complete }) {
  const Icon = complete ? CheckCircle2 : XCircle;

  return (
    <li className="flex items-center gap-3">
      <Icon className={`h-5 w-5 ${complete ? 'text-emerald-600' : 'text-red-500'}`} aria-hidden="true" />
      <span className="text-sm font-medium text-slate-700">{label}</span>
    </li>
  );
}

export default function AnalysisResults({ analysis }) {
  if (!analysis) return null;

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <p className="text-sm font-bold uppercase text-emerald-700">Resume Analysis Complete</p>
      <div className="mt-4 rounded-lg bg-slate-950 p-5 text-white">
        <p className="text-sm text-slate-300">Portfolio Readiness Score</p>
        <p className="mt-2 text-4xl font-bold text-emerald-300">{analysis.readinessScore}%</p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="text-lg font-bold text-slate-950">Required Sections</h3>
          <ul className="mt-4 space-y-3">
            {analysis.requiredSections.map((section) => (
              <SectionStatus key={section} label={section} complete={analysis.sectionStatus[section]} />
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-lg font-bold text-slate-950">Recommended Sections</h3>
          <ul className="mt-4 space-y-3">
            {analysis.recommendedSections.map((section) => (
              <SectionStatus key={section} label={section} complete={analysis.sectionStatus[section]} />
            ))}
          </ul>
        </div>
      </div>

      {analysis.missingSections.length ? (
        <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-5">
          <h3 className="font-bold text-amber-950">Missing Information</h3>
          <ul className="mt-3 list-inside list-disc space-y-1 text-sm text-amber-900">
            {analysis.missingSections.map((section) => (
              <li key={section}>{section}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
